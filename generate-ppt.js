const pptxgen = require("pptxgenjs");

let pptx = new pptxgen();
pptx.layout = 'LAYOUT_16x9';

// Slide 1: Title
let slide1 = pptx.addSlide();
slide1.background = { color: "0F172A" }; // dark slate
slide1.addText("MEDORA", { x: 0, y: 2.0, w: "100%", h: 1.5, align: "center", fontSize: 56, color: "3B82F6", bold: true });
slide1.addText("Your Bilingual AI Medical Assistant", { x: 0, y: 3.5, w: "100%", h: 1, align: "center", fontSize: 24, color: "FFFFFF" });
slide1.addText("Privacy-First, Local AI Powered", { x: 0, y: 4.2, w: "100%", h: 1, align: "center", fontSize: 18, color: "94A3B8" });

// Slide 2: Problem Statement
let slide2 = pptx.addSlide();
slide2.background = { color: "F8FAFC" };
slide2.addText("The Problem", { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 36, color: "1E293B", bold: true });
slide2.addShape(pptx.ShapeType.line, { x: 0.5, y: 1.3, w: "90%", h: 0, line: { color: "3B82F6", width: 2 } });
slide2.addText([
    { text: "1. Lack of Privacy: ", options: { bold: true, color: "333333" } },
    { text: "Sending sensitive health data to cloud servers is a privacy risk.\n\n" },
    { text: "2. Language Barriers: ", options: { bold: true, color: "333333" } },
    { text: "Most medical bots don't understand regional languages naturally.\n\n" },
    { text: "3. Robotic & Slow: ", options: { bold: true, color: "333333" } },
    { text: "Users face high latency and robotic voices in traditional chatbots.\n\n" },
    { text: "4. Premature Conclusions: ", options: { bold: true, color: "333333" } },
    { text: "Bots diagnose instantly instead of asking proper follow-up questions." }
], { x: 0.5, y: 1.8, w: "90%", h: 4, fontSize: 20, color: "475569", lineSpacing: 36 });

// Slide 3: The Solution (Medora)
let slide3 = pptx.addSlide();
slide3.background = { color: "FFFFFF" };
slide3.addText("Our Solution: Medora", { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 36, color: "1E293B", bold: true });
slide3.addShape(pptx.ShapeType.line, { x: 0.5, y: 1.3, w: "90%", h: 0, line: { color: "3B82F6", width: 2 } });
slide3.addText([
    { text: "100% Local AI", options: { bold: true, color: "2563EB" } },
    { text: "\nPowered by Ollama. No health data leaves your device.\n\n" },
    { text: "Bilingual Empathy", options: { bold: true, color: "2563EB" } },
    { text: "\nSpeaks naturally in Hindi, English, and Hinglish.\n\n" },
    { text: "Zero-Latency Voice", options: { bold: true, color: "2563EB" } },
    { text: "\nInstant conversational TTS chunking with natural fillers.\n\n" },
    { text: "Smart Clinical Questioning", options: { bold: true, color: "2563EB" } },
    { text: "\nAsks clarifying questions before making disease category suggestions." }
], { x: 0.5, y: 1.8, w: "90%", h: 4.5, fontSize: 18, color: "333333" });

// Slide 4: Key Features Breakdown
let slide4 = pptx.addSlide();
slide4.background = { color: "F8FAFC" };
slide4.addText("Core Features", { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 36, color: "1E293B", bold: true });
slide4.addShape(pptx.ShapeType.line, { x: 0.5, y: 1.3, w: "90%", h: 0, line: { color: "3B82F6", width: 2 } });
slide4.addText([
    { text: "Real-time Speech-to-Text & TTS: ", options: { bold: true } },
    { text: "Hands-free mic integration.\n\n" },
    { text: "Image & Report Recognition: ", options: { bold: true } },
    { text: "Native support for uploading prescriptions & blood tests.\n\n" },
    { text: "Automatic Disease Categorization: ", options: { bold: true } },
    { text: "Tags context like (Gastrointestinal, Neurology, Orthopedics).\n\n" },
    { text: "1-Click Authentication Engine: ", options: { bold: true } },
    { text: "Pre-built secure JWT auth system via NextAuth v5 & MongoDB." }
], { x: 0.5, y: 1.8, w: "90%", h: 4, fontSize: 20, color: "475569", lineSpacing: 36, bullet: true });

// Slide 5: Tech Stack
let slide5 = pptx.addSlide();
slide5.background = { color: "FFFFFF" };
slide5.addText("Technology Stack", { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 36, color: "1E293B", bold: true });
slide5.addShape(pptx.ShapeType.line, { x: 0.5, y: 1.3, w: "90%", h: 0, line: { color: "3B82F6", width: 2 } });

slide5.addText("Frontend", { x: 0.5, y: 1.8, w: "40%", h: 0.5, fontSize: 24, color: "2563EB", bold: true });
slide5.addText("• Next.js 16 (App Router)\n• React 19\n• Tailwind CSS v4\n• Shadcn UI / Lucide Icons", 
    { x: 0.5, y: 2.3, w: "40%", h: 2, fontSize: 18, color: "333333" });

slide5.addText("Backend & Logic", { x: 5.0, y: 1.8, w: "40%", h: 0.5, fontSize: 24, color: "2563EB", bold: true });
slide5.addText("• Vercel AI SDK v7\n• NextAuth v5 (Auth.js)\n• Next.js API Routes\n• Web Speech API", 
    { x: 5.0, y: 2.3, w: "40%", h: 2, fontSize: 18, color: "333333" });

slide5.addText("AI & Database", { x: 0.5, y: 4.0, w: "90%", h: 0.5, fontSize: 24, color: "2563EB", bold: true });
slide5.addText("• Ollama Engine (Llama 3)\n• MongoDB & bcryptjs", 
    { x: 0.5, y: 4.5, w: "90%", h: 1.5, fontSize: 18, color: "333333" });

// Slide 6: Future Roadmap
let slide6 = pptx.addSlide();
slide6.background = { color: "F8FAFC" };
slide6.addText("Future Roadmap", { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 36, color: "1E293B", bold: true });
slide6.addShape(pptx.ShapeType.line, { x: 0.5, y: 1.3, w: "90%", h: 0, line: { color: "3B82F6", width: 2 } });
slide6.addText([
    { text: "User Accounts: ", options: { bold: true } },
    { text: "Fully activating the 1-click database login system.\n\n" },
    { text: "Health Tracker: ", options: { bold: true } },
    { text: "Tracking vitals (BP, Sugar) over time with charts.\n\n" },
    { text: "Medicine Reminders: ", options: { bold: true } },
    { text: "Push notifications for daily dosages.\n\n" },
    { text: "Cloud Fallback: ", options: { bold: true } },
    { text: "Optional OpenAI API integration for extremely low-end devices." }
], { x: 0.5, y: 1.8, w: "90%", h: 4, fontSize: 20, color: "475569", lineSpacing: 36, bullet: true });

// Slide 7: Thank You
let slide7 = pptx.addSlide();
slide7.background = { color: "0F172A" };
slide7.addText("Thank You", { x: 0, y: 2.5, w: "100%", h: 1.5, align: "center", fontSize: 64, color: "FFFFFF", bold: true });
slide7.addText("Any Questions?", { x: 0, y: 4.0, w: "100%", h: 1, align: "center", fontSize: 24, color: "3B82F6" });

pptx.writeFile({ fileName: "Medora_Presentation.pptx" }).then(() => {
    console.log("PPT generated successfully!");
}).catch(err => console.error(err));
