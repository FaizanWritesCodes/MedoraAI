import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import HealthRecord from '@/models/HealthRecord';
import mongoose from 'mongoose';

const SEVERITY_RANK: Record<string, number> = { mild: 1, moderate: 2, severe: 3 };

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user || !user.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
      await connectToDatabase();
    } catch (dbErr) {
      console.warn('Database temporarily offline during health analysis:', dbErr);
      return NextResponse.json({
        success: true,
        hasData: false,
        metrics: {
          totalRecords: 0,
          abnormalEntries: 0,
          abnormalPercentage: 0,
          avgBloodPressure: 'N/A',
          avgGlucose: 'N/A',
          medicationsLogged: [],
        },
        recurringSymptoms: [],
        medicationHistory: [],
        concerningPatterns: [],
        followUpSuggestions: [],
        allergies: [],
        conditions: [],
        lifestyleFactors: [],
        timeline: [],
        insights: [
          'Database is currently reconnecting. Chat with Medora AI to log symptoms and monitor health trends over time.',
        ],
        disclaimer:
          'AI-observed patterns and summaries are derived solely from your reported logs. They are NOT confirmed medical diagnoses. Always consult a qualified physician.',
      });
    }

    const records = await HealthRecord.find({
      userId: new mongoose.Types.ObjectId(user.userId),
    })
      .sort({ recordedAt: 1 })
      .lean();

    if (!records || records.length === 0) {
      return NextResponse.json({
        success: true,
        hasData: false,
        message: 'No health records found yet. Chat with Medora or record vitals to generate health analysis.',
      });
    }

    const symptomStats: Record<
      string,
      {
        count: number;
        severities: Array<string>;
        dates: Date[];
        durations: string[];
      }
    > = {};

    const medHistoryMap: Record<
      string,
      { name: string; dosages: Set<string>; count: number; firstLogged: Date; lastLogged: Date }
    > = {};

    const allergiesSet = new Set<string>();
    const conditionsSet = new Set<string>();
    const lifestyleSet = new Set<string>();

    let totalVitalsEntries = 0;
    let bpReadingsCount = 0;
    let sumSystolic = 0;
    let sumDiastolic = 0;
    const bpTrajectory: number[] = [];
    let glucoseReadingsCount = 0;
    let sumGlucose = 0;
    let abnormalEntriesCount = 0;

    const timelineData: Record<
      string,
      { date: string; symptomCount: number; avgBpSys: number | null; avgGlucose: number | null }
    > = {};

    for (const r of records) {
      totalVitalsEntries++;
      if (r.isAbnormal) abnormalEntriesCount++;

      const recDate = new Date(r.recordedAt);
      const dKey = recDate.toISOString().split('T')[0];
      if (!timelineData[dKey]) {
        timelineData[dKey] = { date: dKey, symptomCount: 0, avgBpSys: null, avgGlucose: null };
      }

      if (Array.isArray(r.symptoms)) {
        for (const s of r.symptoms) {
          const symName = String(s).trim();
          if (!symName) continue;
          timelineData[dKey].symptomCount++;

          if (!symptomStats[symName]) {
            symptomStats[symName] = {
              count: 0,
              severities: [],
              dates: [],
              durations: [],
            };
          }
          symptomStats[symName].count++;
          symptomStats[symName].dates.push(recDate);
          if (r.severity) symptomStats[symName].severities.push(r.severity);
          if (r.duration) symptomStats[symName].durations.push(r.duration);
        }
      }

      // Medications (including dosage if captured)
      if (Array.isArray(r.medicationDetails) && r.medicationDetails.length > 0) {
        for (const md of r.medicationDetails) {
          const name = String(md.name || '').trim();
          if (!name) continue;
          if (!medHistoryMap[name]) {
            medHistoryMap[name] = { name, dosages: new Set(), count: 0, firstLogged: recDate, lastLogged: recDate };
          }
          medHistoryMap[name].count++;
          if (md.dosage) medHistoryMap[name].dosages.add(md.dosage);
          medHistoryMap[name].lastLogged = recDate;
        }
      } else if (Array.isArray(r.medicationsMentioned)) {
        for (const m of r.medicationsMentioned) {
          const name = String(m).trim();
          if (!name) continue;
          if (!medHistoryMap[name]) {
            medHistoryMap[name] = { name, dosages: new Set(), count: 0, firstLogged: recDate, lastLogged: recDate };
          }
          medHistoryMap[name].count++;
          medHistoryMap[name].lastLogged = recDate;
        }
      }

      if (Array.isArray(r.allergies)) r.allergies.forEach((a: string) => allergiesSet.add(a));
      if (Array.isArray(r.medicalConditions)) r.medicalConditions.forEach((c: string) => conditionsSet.add(c));
      if (Array.isArray(r.medicalHistory)) r.medicalHistory.forEach((c: string) => conditionsSet.add(c));
      if (Array.isArray(r.lifestyleFactors)) r.lifestyleFactors.forEach((l: string) => lifestyleSet.add(l));

      if (r.bloodPressure?.systolic && r.bloodPressure?.diastolic) {
        bpReadingsCount++;
        sumSystolic += r.bloodPressure.systolic;
        sumDiastolic += r.bloodPressure.diastolic;
        bpTrajectory.push(r.bloodPressure.systolic);
        timelineData[dKey].avgBpSys = r.bloodPressure.systolic;
      }

      if (r.bloodGlucose?.value) {
        glucoseReadingsCount++;
        sumGlucose += r.bloodGlucose.value;
        timelineData[dKey].avgGlucose = r.bloodGlucose.value;
      }
    }

    // Analyze symptom recurrence & change trajectory over time
    const recurringSymptoms = Object.entries(symptomStats)
      .map(([symptom, data]) => {
        const firstRank = data.severities[0] ? SEVERITY_RANK[data.severities[0]] || 0 : 0;
        const lastRank =
          data.severities.length > 0
            ? SEVERITY_RANK[data.severities[data.severities.length - 1]] || 0
            : 0;
        let trend: 'worsening' | 'improving' | 'stable' | 'unrated' = 'unrated';
        if (firstRank && lastRank) {
          if (lastRank > firstRank) trend = 'worsening';
          else if (lastRank < firstRank) trend = 'improving';
          else trend = 'stable';
        } else if (data.count >= 2) {
          trend = 'stable';
        }

        const predominantSeverity =
          data.severities.includes('severe')
            ? 'severe'
            : data.severities.includes('moderate')
            ? 'moderate'
            : data.severities.includes('mild')
            ? 'mild'
            : 'unreported';

        return {
          symptom,
          frequency: data.count,
          isRecurring: data.count >= 2,
          firstDate: data.dates[0],
          lastDate: data.dates[data.dates.length - 1],
          predominantSeverity,
          trend,
        };
      })
      .sort((a, b) => b.frequency - a.frequency);

    const avgSystolic = bpReadingsCount > 0 ? Math.round(sumSystolic / bpReadingsCount) : null;
    const avgDiastolic = bpReadingsCount > 0 ? Math.round(sumDiastolic / bpReadingsCount) : null;
    const avgGlucose = glucoseReadingsCount > 0 ? Math.round(sumGlucose / glucoseReadingsCount) : null;
    const abnormalPercentage = Math.round((abnormalEntriesCount / totalVitalsEntries) * 100);

    // Detect potentially concerning longitudinal patterns & follow-up recommendations
    const concerningPatterns: string[] = [];
    const followUpSuggestions: string[] = [];

    const recurringList = recurringSymptoms.filter((s) => s.isRecurring);
    const hasHeadache = recurringSymptoms.some((s) => s.symptom === 'Headache');
    const hasFever = recurringSymptoms.some((s) => s.symptom === 'Fever');
    const hasChestOrBreath = recurringSymptoms.some(
      (s) => s.symptom === 'Chest Pain' || s.symptom === 'Shortness of Breath'
    );

    if (hasChestOrBreath) {
      concerningPatterns.push(
        'Cardiopulmonary symptom (Chest Pain or Shortness of Breath) recorded in your history — urgent medical evaluation is warranted if symptoms persist or recur.'
      );
      followUpSuggestions.push('Schedule an immediate clinical assessment or dial 112 during active chest pressure or breathlessness.');
    }

    if (hasHeadache && avgSystolic && avgSystolic >= 135) {
      concerningPatterns.push(
        `Elevated blood pressure (avg ${avgSystolic}/${avgDiastolic} mmHg) co-occurring with reported Headache — monitor BP twice daily in a rested state.`
      );
      followUpSuggestions.push('Share your morning and evening BP log along with headache frequency with a primary care physician.');
    }

    if (bpTrajectory.length >= 2 && bpTrajectory[bpTrajectory.length - 1] - bpTrajectory[0] >= 10) {
      concerningPatterns.push(
        `Upward Blood Pressure trend observed (${bpTrajectory[0]} → ${bpTrajectory[bpTrajectory.length - 1]} mmHg systolic).`
      );
    }

    if (hasFever && abnormalEntriesCount >= 2) {
      concerningPatterns.push('Repeated febrile or abnormal temperature entries detected across logs.');
      followUpSuggestions.push('If fever persists beyond 3 days or exceeds 103°F, book an in-person clinical evaluation.');
    }

    if (recurringList.some((r) => r.trend === 'worsening')) {
      const worsened = recurringList.filter((r) => r.trend === 'worsening').map((r) => r.symptom);
      concerningPatterns.push(`Severity escalation reported over time for: ${worsened.join(', ')}.`);
      followUpSuggestions.push('Consult a doctor soon regarding symptoms that are increasing in intensity.');
    }

    if (followUpSuggestions.length === 0) {
      followUpSuggestions.push(
        'Continue logging vitals and symptoms consistently so longitudinal patterns remain accurate for your next routine doctor visit.'
      );
    }

    // Natural-Language Health Insights Summary
    const insights: string[] = [];
    const topSymptom = recurringSymptoms[0];
    if (topSymptom && topSymptom.isRecurring) {
      insights.push(
        `Recurring Symptom Observation: "${topSymptom.symptom}" appeared ${topSymptom.frequency} times (${topSymptom.trend} pattern). This is an observational log pattern, not a diagnosis.`
      );
    } else if (topSymptom) {
      insights.push(`Most recent symptom focus: "${topSymptom.symptom}" (logged ${topSymptom.frequency} time).`);
    }

    if (avgSystolic && avgDiastolic) {
      if (avgSystolic >= 140 || avgDiastolic >= 90) {
        insights.push(
          `Blood Pressure Average (${avgSystolic}/${avgDiastolic} mmHg): Readings average in the hypertensive range — physician follow-up recommended.`
        );
      } else if (avgSystolic <= 120 && avgDiastolic <= 80) {
        insights.push(`Blood Pressure Average (${avgSystolic}/${avgDiastolic} mmHg): Within typical healthy resting baseline.`);
      } else {
        insights.push(`Blood Pressure Average (${avgSystolic}/${avgDiastolic} mmHg): Mildly elevated baseline; track sodium and rest.`);
      }
    }

    if (avgGlucose) {
      insights.push(
        avgGlucose > 140
          ? `Blood Glucose Average (${avgGlucose} mg/dL): Trending above optimal target; note fasting vs post-meal context.`
          : `Blood Glucose Average (${avgGlucose} mg/dL): Within typical glycemic baseline.`
      );
    }

    if (Object.keys(medHistoryMap).length > 0) {
      insights.push(
        `Medication History: User-reported intakes include ${Object.keys(medHistoryMap).join(', ')}.`
      );
    }

    insights.push(...concerningPatterns);

    const medicationHistory = Object.values(medHistoryMap).map((m) => ({
      name: m.name,
      dosages: Array.from(m.dosages),
      count: m.count,
      firstLogged: m.firstLogged,
      lastLogged: m.lastLogged,
    }));

    return NextResponse.json({
      success: true,
      hasData: true,
      metrics: {
        totalRecords: totalVitalsEntries,
        abnormalEntries: abnormalEntriesCount,
        abnormalPercentage,
        avgBloodPressure: avgSystolic && avgDiastolic ? `${avgSystolic}/${avgDiastolic} mmHg` : 'N/A',
        avgGlucose: avgGlucose ? `${avgGlucose} mg/dL` : 'N/A',
        medicationsLogged: Object.keys(medHistoryMap),
      },
      recurringSymptoms,
      medicationHistory,
      concerningPatterns,
      followUpSuggestions,
      allergies: Array.from(allergiesSet),
      conditions: Array.from(conditionsSet),
      lifestyleFactors: Array.from(lifestyleSet),
      timeline: Object.values(timelineData).slice(-14),
      insights,
      disclaimer:
        'AI-generated summaries and pattern notices are derived solely from your recorded entries and conversations. They do NOT represent a confirmed medical diagnosis and never replace a qualified doctor.',
    });
  } catch (error: any) {
    console.error('Health Analysis API Error:', error);
    return NextResponse.json(
      { error: 'An error occurred while analyzing health history.' },
      { status: 500 }
    );
  }
}
