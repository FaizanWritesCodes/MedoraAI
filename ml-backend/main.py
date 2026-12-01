from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import pandas as pd
import numpy as np
import re
from datetime import datetime
from sklearn.tree import DecisionTreeClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
import logging

logging.basicConfig(level=logging.INFO)

app = FastAPI(title="Medora ML Service")

# Define all possible symptoms
SYMPTOMS = [
    "fever", "cough", "body_pain", "headache", "sore_throat", 
    "fatigue", "nausea", "vomiting", "diarrhea", "shortness_of_breath",
    "loss_of_taste_or_smell", "chest_pain", "dizziness"
]

# Create a small synthetic dataset for demonstration purposes
# In a real scenario, this would be loaded from a CSV (e.g., Kaggle Disease Symptom Prediction dataset)
def generate_synthetic_data():
    data = []
    labels = []
    
    # Viral Infection (Common Cold / Flu)
    for _ in range(100):
        data.append([1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0])
        labels.append("Viral Respiratory Illness")
        
    # Food Poisoning / Gastroenteritis
    for _ in range(100):
        data.append([1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 1])
        labels.append("Gastroenteritis")
        
    # COVID-19 like
    for _ in range(100):
        data.append([1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0])
        labels.append("COVID-19 Suspect")
        
    # Migraine
    for _ in range(50):
        data.append([0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 1])
        labels.append("Migraine")
        
    # Stress / Fatigue
    for _ in range(50):
        data.append([0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0])
        labels.append("Stress / Fatigue")

    # Heart Issue (Emergency)
    for _ in range(20):
        data.append([0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 1, 1])
        labels.append("Possible Cardiac Event")

    df = pd.DataFrame(data, columns=SYMPTOMS)
    df['disease'] = labels
    return df

# Train the model globally when the service starts
logging.info("Generating synthetic data and training model...")
df = generate_synthetic_data()
X = df[SYMPTOMS]
y = df['disease']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
model = DecisionTreeClassifier(random_state=42)
model.fit(X_train, y_train)

y_pred = model.predict(X_test)
accuracy = accuracy_score(y_test, y_pred)
logging.info(f"Model trained successfully! Accuracy on test set: {accuracy:.2f}")

class SymptomRequest(BaseModel):
    symptoms: List[str]
    duration: str
    severity: str

@app.get("/health")
def health_check():
    return {"status": "healthy", "model_accuracy": accuracy}

@app.post("/predict")
def predict_disease(request: SymptomRequest):
    try:
        # Feature Encoding
        features = np.zeros(len(SYMPTOMS))
        for symptom in request.symptoms:
            if symptom in SYMPTOMS:
                features[SYMPTOMS.index(symptom)] = 1
                
        # Prediction
        prediction = model.predict([features])[0]
        
        # Calculate mock probabilities / confidence
        probabilities = model.predict_proba([features])[0]
        confidence = float(max(probabilities))
        
        # Determine risk level based on prediction
        risk_level = "LOW"
        if prediction in ["Possible Cardiac Event"]:
            risk_level = "HIGH"
        elif prediction in ["COVID-19 Suspect", "Gastroenteritis"]:
            risk_level = "MODERATE"
            
        # Emergency triage check
        emergency_symptoms = ["chest_pain", "shortness_of_breath", "loss_of_consciousness", "severe_bleeding"]
        has_emergency = any(s in emergency_symptoms for s in request.symptoms)
        
        if has_emergency:
            risk_level = "CRITICAL"
            
        return {
            "prediction": prediction,
            "confidence": confidence,
            "risk_level": risk_level,
            "emergency_flag": has_emergency,
            "message": "Model evaluation successful."
        }
        
    except Exception as e:
        logging.error(f"Error during prediction: {e}")
        raise HTTPException(status_code=500, detail="Internal server error during prediction")

# -------------------------------------------------------------
# Module 2: AI Medicine Identification & Prescription Matching
# -------------------------------------------------------------

class MedicineOcrRequest(BaseModel):
    raw_text: Optional[str] = ""
    image_base64: Optional[str] = None
    prescribed_drug_name: Optional[str] = None
    prescribed_dosage: Optional[str] = None

class PrescriptionMatchRequest(BaseModel):
    scanned_brand: str
    scanned_salt: Optional[str] = ""
    scanned_dosage: Optional[str] = ""
    prescribed_drug_name: str
    prescribed_dosage: str

VERIFIED_MEDS_DICT = {
    "dolo 650": {
        "brand_name": "Dolo 650",
        "generic_name": "Paracetamol / Acetaminophen",
        "category": "Analgesic & Antipyretic",
        "strengths": ["500mg", "650mg"],
        "indications": ["Fever reduction", "Mild to moderate body pain", "Headache"],
        "adult_dosage": "650 mg orally every 4 to 6 hours as needed. Max 4000 mg/day."
    },
    "crocin": {
        "brand_name": "Crocin Advance",
        "generic_name": "Paracetamol",
        "category": "Analgesic & Antipyretic",
        "strengths": ["500mg", "650mg"],
        "indications": ["Headache", "Body ache", "Fever"],
        "adult_dosage": "500 mg to 1000 mg orally every 4-6 hours."
    },
    "augmentin": {
        "brand_name": "Augmentin 625 Duo",
        "generic_name": "Amoxicillin + Potassium Clavulanate",
        "category": "Broad-Spectrum Antibiotic",
        "strengths": ["375mg", "625mg", "1000mg"],
        "indications": ["Respiratory tract infections", "Sinusitis", "Otitis media", "Skin infections"],
        "adult_dosage": "1 tablet (625mg) orally twice daily with meals."
    },
    "azithral": {
        "brand_name": "Azithral 500",
        "generic_name": "Azithromycin Dihydrate",
        "category": "Macrolide Antibiotic",
        "strengths": ["250mg", "500mg"],
        "indications": ["Throat infections", "Bronchitis", "Pneumonia"],
        "adult_dosage": "500 mg once daily orally for 3 to 5 days."
    },
    "glycomet": {
        "brand_name": "Glycomet 500",
        "generic_name": "Metformin Hydrochloride",
        "category": "Oral Antidiabetic",
        "strengths": ["500mg", "850mg", "1000mg"],
        "indications": ["Type 2 Diabetes Mellitus glycemic management"],
        "adult_dosage": "500 mg orally once or twice daily with meals."
    },
    "telma": {
        "brand_name": "Telma 40",
        "generic_name": "Telmisartan",
        "category": "Antihypertensive",
        "strengths": ["20mg", "40mg", "80mg"],
        "indications": ["Essential Hypertension (High Blood Pressure)"],
        "adult_dosage": "40 mg orally once daily in the morning."
    },
    "pan 40": {
        "brand_name": "Pan 40",
        "generic_name": "Pantoprazole Sodium",
        "category": "Proton Pump Inhibitor",
        "strengths": ["20mg", "40mg"],
        "indications": ["Gastroesophageal Reflux Disease (GERD)", "Gastritis", "Peptic Ulcers"],
        "adult_dosage": "40 mg orally once daily before breakfast."
    }
}

@app.post("/ocr/medicine-packaging")
def ocr_medicine_packaging(request: MedicineOcrRequest):
    """
    Extracts medicine metadata, batch number, expiry date, active ingredient,
    and calculates confidence levels from packaging text/OCR stream.
    """
    text = (request.raw_text or "").strip()
    
    # 1. Batch number pattern
    batch_num = None
    batch_match = re.search(r'(?:B\.?\s*No\.?|Batch\s*(?:No\.?)?|Lot\s*(?:No\.?)?|B\s*#)[:\s]*([A-Z0-9\-_]{3,15})', text, re.IGNORECASE)
    if batch_match:
        batch_num = batch_match.group(1).strip()
        
    # 2. Expiry date pattern
    exp_date = None
    exp_match = re.search(r'(?:EXP\.?(?:\s*DATE)?|Expiry(?:\s*Date)?|Exp(?:\s*Date)?|Use\s*Before)[:\s]*([0-9]{1,2}[\/\-\.][0-9]{2,4}|[A-Za-z]{3}[\/\-\s\.]*[0-9]{2,4})', text, re.IGNORECASE)
    if exp_match:
        exp_date = exp_match.group(1).strip()

    # 3. Dosage pattern
    dosage = None
    dose_match = re.search(r'\b(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml|iu)\b', text, re.IGNORECASE)
    if dose_match:
        dosage = f"{dose_match.group(1)} {dose_match.group(2).lower()}"

    # 4. Verified medicine dictionary lookup
    matched_med = None
    lower_text = text.lower()
    for key, val in VERIFIED_MEDS_DICT.items():
        if key in lower_text or val["brand_name"].lower() in lower_text or val["generic_name"].lower() in lower_text:
            matched_med = val
            break

    confidence_score = 25
    if matched_med: confidence_score += 40
    if dosage: confidence_score += 15
    if batch_num: confidence_score += 10
    if exp_date: confidence_score += 10
    confidence_score = min(confidence_score, 98)

    confidence_level = "LOW"
    if confidence_score >= 75:
        confidence_level = "HIGH"
    elif confidence_score >= 50:
        confidence_level = "MEDIUM"

    return {
        "raw_text": text,
        "brand_name": matched_med["brand_name"] if matched_med else (text.split("\n")[0] if text else "Unknown"),
        "generic_salt": matched_med["generic_name"] if matched_med else "Unverified Salt",
        "dosage": dosage or (matched_med["strengths"][0] if matched_med else "Unspecified"),
        "batch_number": batch_num or "Not Detected",
        "expiry_date": exp_date or "Not Detected",
        "confidence_score": confidence_score,
        "confidence_level": confidence_level,
        "verified_medicine_info": matched_med,
        "safety_disclaimer": "CRITICAL: Image-based OCR identifies packaging text only. It cannot verify whether a medicine is genuine, counterfeit, or safe. Never change prescribed dosage without consulting a doctor."
    }

@app.post("/ocr/match-prescription")
def match_prescription(request: PrescriptionMatchRequest):
    """
    Compares packaging OCR results against prescribed drug and flags dosage discrepancies.
    """
    s_brand = request.scanned_brand.lower().strip()
    s_salt = (request.scanned_salt or "").lower().strip()
    p_drug = request.prescribed_drug_name.lower().strip()

    is_brand_match = p_drug in s_brand or s_brand in p_drug
    is_salt_match = is_brand_match or (s_salt and (p_drug in s_salt or s_salt in p_drug))

    # Extract numerical dosage
    def get_num_dose(dose_str):
        m = re.search(r'(\d+(?:\.\d+)?)', dose_str or "")
        return float(m.group(1)) if m else None

    s_dose_num = get_num_dose(request.scanned_dosage)
    p_dose_num = get_num_dose(request.prescribed_dosage)

    is_dosage_match = True
    dosage_warning = None

    if s_dose_num is not None and p_dose_num is not None:
        if s_dose_num != p_dose_num:
            is_dosage_match = False
            dosage_warning = f"CRITICAL DOSAGE MISMATCH: Prescribed strength is {request.prescribed_dosage}, but packaging indicates {request.scanned_dosage}. Do not take this medication without consulting your doctor."

    if not is_salt_match and not is_brand_match:
        status = "NOT_PRESCRIBED"
        notes = f"Scanned medicine '{request.scanned_brand}' does not match prescribed drug '{request.prescribed_drug_name}'."
    elif not is_dosage_match:
        status = "DOSAGE_MISMATCH"
        notes = f"Drug matches ({request.prescribed_drug_name}), but dosage differs."
    elif is_brand_match:
        status = "EXACT_MATCH"
        notes = f"Verified: Scanned packaging matches prescribed drug '{request.prescribed_drug_name}' ({request.prescribed_dosage})."
    else:
        status = "SALT_MATCH_DIFFERENT_BRAND"
        notes = f"Generic Equivalent: Scanned brand shares the active ingredient with prescribed drug '{request.prescribed_drug_name}'."

    return {
        "status": status,
        "is_brand_match": is_brand_match,
        "is_salt_match": is_salt_match,
        "is_dosage_match": is_dosage_match,
        "notes": notes,
        "warning": dosage_warning
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
