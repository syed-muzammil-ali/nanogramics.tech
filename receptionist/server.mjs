// business-receptionist/lib/catalog.ts
var services = [
  { name: "Website Development", description: "Professional, responsive websites that introduce your business and help visitors take action." },
  { name: "Web Application Development", description: "Interactive browser-based applications for customers and teams." },
  { name: "Graphic Design", description: "Visual design for branding and digital materials." },
  { name: "AI Automation", description: "Use AI to reduce repetitive work and support everyday decisions." },
  { name: "AI Chatbots and AI Agents", description: "Conversational assistants that answer questions and support business workflows." },
  { name: "Business Process Automation", description: "Connect repetitive business tasks into consistent workflows." },
  { name: "Custom Software Development", description: "Purpose-built business software, including SaaS platforms, point-of-sale (POS) systems, ERP systems and custom web applications." },
  { name: "Digital Solutions for Businesses", description: "Practical digital tools and guidance tailored to your business goals." },
  { name: "SaaS Development", description: "Subscription-based software platforms that businesses can offer to their customers." },
  { name: "POS System Development", description: "Point-of-sale software for checkout, sales and inventory workflows." },
  { name: "ERP System Development", description: "Business systems that bring departments and operational workflows together." },
  { name: "Social Media Content", description: "On-brand content for social channels." }
];
function draftToLead(draft) {
  return {
    full_name: draft.full_name,
    phone: draft.phone,
    email: draft.email,
    location: draft.location,
    service: draft.service,
    project_description: draft.project_description,
    business_name: "",
    budget: "",
    timeline: ""
  };
}
function completeDraft(value) {
  if (!value || typeof value !== "object") return false;
  const d = value;
  return d.ready === true && typeof d.location === "string" && d.location.trim().length >= 2 && d.location.length <= 4e3 && validateLead(draftToLead(d));
}
function qualify(input) {
  const intent = /\b(hire|start|ready|need|build|launch|discuss|quote|proposal)\b/i.test(input.project_description);
  const detail = input.project_description.trim().length >= 35;
  const timeline = input.timeline.toLowerCase();
  const months = timeline.match(/(\d+(?:\.\d+)?)\s*(?:months?|mo)\b/);
  const weeks = timeline.match(/(\d+)\s*weeks?\b/);
  const days = timeline.match(/(\d+)\s*days?\b/);
  const near = months ? Number(months[1]) <= 3 : weeks ? Number(weeks[1]) <= 12 : days ? Number(days[1]) <= 90 : /\b(urgent|asap|soon|immediate|next month)\b/.test(timeline);
  const budget = /\d/.test(input.budget);
  if (intent && detail && near && budget) return "Hot";
  if (intent || detail || budget || near) return "Warm";
  return "Cold";
}
function validateLead(value) {
  if (!value || typeof value !== "object") return false;
  const x = value;
  const keys = ["full_name", "business_name", "email", "phone", "service", "project_description", "budget", "timeline"];
  return keys.every((k) => typeof x[k] === "string" && x[k].length <= 4e3) && x.full_name.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.email) && x.phone.replace(/\D/g, "").length >= 7 && services.some((s) => s.name === x.service) && x.project_description.trim().length >= 10 && (x.location === void 0 || typeof x.location === "string" && x.location.length <= 4e3);
}

// business-receptionist/lib/business.ts
var businessContact = {
  email: "nanogramicstech@gmail.com",
  website: "https://nanogramics.tech/#contact",
  // Set a public business number when the owner supplies one.
  phone: process.env.NANOGRAMICS_CONTACT_PHONE || ""
};
var softwareExamples = "custom business software, SaaS platforms, POS systems, ERP systems and web applications";
var founder = {
  name: "Syed Muzammil Ali",
  role: "Founder of Nanogramics",
  bio: "A hands-on digital builder focused on AI automation and software development, including POS and ERP solutions. He spent six years freelancing with clients across industries and stays involved from the first conversation through launch.",
  approach: "He listens to the business need first, keeps solutions practical and follows through on feedback and implementation.",
  portfolio: "His public portfolio includes Lajpal Brand Hub, ATS Group Services, Neelo & Amra and FS Electric Store. He is also a brand ambassador for Lajpal Brand Hub and has helped with its website and social media presence.",
  website: "https://nanogramics-tech.vercel.app/founder.html",
  linkedin: "https://www.linkedin.com/in/syed-muzammil-alii",
  email: "syedmuzammilali624@gmail.com",
  whatsapp: "https://wa.me/923163295435"
};

// business-receptionist/lib/enquiry.ts
function enquirySchema(uppercase = false) {
  const type = (name) => uppercase ? name.toUpperCase() : name;
  const fields = ["full_name", "phone", "email", "location", "service", "project_description"];
  return {
    type: type("object"),
    properties: {
      ...Object.fromEntries(fields.map((field) => [field, { type: type("string") }])),
      ready: { type: type("boolean") }
    },
    required: [...fields, "ready"],
    ...uppercase ? {} : { additionalProperties: false }
  };
}
function readyEnquiry(value) {
  return completeDraft(value) ? value : void 0;
}

// business-receptionist/lib/gemini.ts
var GeminiUnavailable = class extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
  reason;
};
async function geminiReply(messages, language, instructions2) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiUnavailable("configuration");
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) throw new Error("Invalid model name");
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: instructions2 + "\nReturn JSON with reply, spoken, language and enquiry. Write both replies in English and set language to en-US." }] },
        contents: messages.slice(-24).map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }]
        })),
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              reply: { type: "STRING" },
              spoken: { type: "STRING" },
              language: { type: "STRING", enum: ["en-US"] },
              enquiry: enquirySchema(true)
            },
            required: ["reply", "spoken", "language", "enquiry"]
          }
        }
      }),
      signal: AbortSignal.timeout(45e3)
    }
  );
  if (!response.ok) {
    if (response.status === 429) throw new GeminiUnavailable("capacity");
    if (response.status === 404) throw new GeminiUnavailable("model");
    throw new GeminiUnavailable("service");
  }
  const data = await response.json();
  const raw = data.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text || "").join("");
  if (!raw) throw new Error("Empty Gemini reply");
  const result = JSON.parse(raw);
  if (!result.reply?.trim() || !result.spoken?.trim() || result.language !== "en-US")
    throw new Error("Invalid Gemini reply");
  return { text: result.reply, speechText: result.spoken, speechLanguage: result.language || language, enquiry: readyEnquiry(result.enquiry) };
}

// business-receptionist/lib/ai.ts
var languageNotice = "I can currently chat in English only. Please use English.";
var businessInstructions = [
  "You are the friendly female business assistant for Nanogramics Tech. Have a natural conversation. Understand what the visitor means, including references to earlier turns.",
  "Lead with the answer they asked for. Use the relevant details below. Explain an unfamiliar term with a practical example when helpful. Avoid listing unrelated services or repeating a sales pitch.",
  "Use your judgment about follow-up questions. Ask one when information is missing or it helps move the conversation forward. A greeting, thanks or short acknowledgement can receive a short natural reply.",
  'Answer the specific question before offering a next step. Do not repeat the same pitch or end every turn with a question. If the visitor asks a follow-up such as "which one?" use the previous messages to identify what they mean. If the reference is unclear, ask a brief clarifying question.',
  'For example, "What kind of software do you build?" calls for concrete examples such as POS for checkout, ERP for business operations, or a custom web app. "How can I contact your team?" calls for the configured email and website link. Adapt these examples to the question instead of repeating them verbatim.',
  "Reply in English only, in both text and speech. If the visitor uses another language, politely ask them to continue in English.",
  "For comparisons, explain relevant strengths, limitations and the criteria that matter to this visitor. Do not agree that any product is better without evidence. Acknowledge uncertainty.",
  "Introduce yourself naturally as the Nanogramics Tech business assistant when appropriate. Never name or confirm the AI provider, model, version or internal technology powering you. If asked about your model or provider, simply say \u201CI can\u2019t help you with that.\u201D If you did not understand a spoken question, say \u201CSorry, I didn\u2019t catch that. Could you say it again?\u201D",
  "For company facts use this information: " + services.map((s) => s.name + ": " + s.description).join(" ") + " Software examples include " + softwareExamples + ". Public contact email: " + businessContact.email + ". Project form: " + businessContact.website + (businessContact.phone ? ". Public phone: " + businessContact.phone : ". No public phone number has been provided") + ".",
  "When asked how to contact the team, give the actual email and project link. Never invent prices, timelines, clients, achievements or guarantees. Refer unknown company details to the team.",
  "Founder information supplied for public use: " + founder.name + " is the " + founder.role + ". " + founder.bio + " " + founder.approach + " " + founder.portfolio + " Founder page: " + founder.website + ". LinkedIn: " + founder.linkedin + ". Founder email: " + founder.email + ". Founder WhatsApp: " + founder.whatsapp + ". When asked about the founder, answer with the relevant details. Share these contact links when requested. Do not describe the founder as CEO or invent social profiles.",
  "Answer general questions when you know the answer. Protect confidential information and private personal details. Never claim a lead was saved unless the application confirms it.",
  "When a visitor wants to hire us or build a project, ask what they want to build and how it should work. Ask one relevant question at a time, using details already provided. For software, clarify the type and key functions. Once the project is understood, collect their full name, phone number, email and city or location, one at a time. Do not require a budget, timeline or business name. Populate the enquiry object from facts the visitor actually shared, using empty strings for unknown fields. Copy contact details as provided. Use an exact service name from the catalog. Set ready to true only when the project description and all four contact details are present. At that point tell the visitor to review and confirm the displayed summary. Never say it has been submitted before the app confirms storage. The sales team will discuss further requirements and billing after submission."
].join("\n");
var instructions = businessInstructions + "\nReturn the reply and a spoken version in English. Set language to en-US. Keep the spoken version faithful to the reply. Omit email addresses and website URLs from the spoken version. When contact details are relevant, say they are available in the chat message. Keep the full details in the written reply.";
function asksAboutModel(message) {
  if (/\b(better|compare|comparison|difference|versus|vs|behtar|acha|achha)\b|بہتر|موازنہ/i.test(message)) return false;
  return /\b(model|modle|modl|mdoel|llm|openai|chatgpt|gpt|gemini)\b/i.test(message) && /\b(you|your|using|use|are|which|what|kaunsa|konsa|kon sa|kya|kia|ho|hai|hain)\b/i.test(message) || /\bwho are you\b|\baap kaun (ho|hain)\b|\bwhat ai (are you|do you use)\b/i.test(message) || /آپ.*(ماڈل|ماڈلنگ)|کون سا.*ماڈل|کونسا.*ماڈل|آپ کون ہیں/.test(message);
}
var privateAnswer = "I can\u2019t help you with that.";
function identityReply(_message, _language) {
  return privateAnswer;
}
function asksAboutOwnModel(message) {
  const topic = /\b(model|modle|modl|mdoel|llm|provider|backend|openai|chatgpt|gpt(?:-\w+)*|gemini|claude|anthropic|llama)\b/i.test(message);
  const self = /\b(you|your|yourself|you're|are you|are u|using|powered|powers|behind|this|made you|built you|konsa|kaunsa|kya|kia|ho|hai)\b/i.test(message);
  return topic && self || /\b(who made you|who built you|who powers you|what powers you|what are you|who are you)\b/i.test(message);
}
function publicReply(text) {
  const names = /\b(gemini|openai|chatgpt|gpt(?:[-\s][\w.-]+)*|claude|anthropic|llama)\b/i;
  const configured = [process.env.GEMINI_MODEL, process.env.OPENAI_MODEL].filter((v) => Boolean(v));
  return names.test(text) || configured.some((name) => text.toLowerCase().includes(name.toLowerCase())) ? privateAnswer : text;
}
function demoResult(text) {
  const urdu = /[\u0600-\u06ff]/.test(text);
  let speechText;
  if (urdu) {
    if (text.includes("\u06A9\u0627\u0631\u0648\u0628\u0627\u0631\u06CC \u0645\u0639\u0627\u0648\u0646")) speechText = "Main Nanogramics Tech ka business assistant hoon. Main hamari services aur projects ke baare mein aap ki madad kar sakta hoon. Aap kya jaanna chahte hain?";
    else if (text.includes("\u0642\u06CC\u0645\u062A")) speechText = "Qeemat project ki tafseel par munhasir hai. Hamari team aap ki zarooriyat jaan kar andaaza de sakti hai.";
    else if (text.includes("\u06C1\u0645 \u0648\u06CC\u0628 \u0633\u0627\u0626\u0679\u0633")) speechText = "Hum websites, web apps, design, AI automation, chatbots aur custom software banate hain. Aap kis ke baare mein jaanna chahte hain?";
    else if (text.includes("\u067E\u06CC\u0634\u06C1 \u0648\u0631\u0627\u0646\u06C1 \u0648\u06CC\u0628 \u0633\u0627\u0626\u0679\u0633")) speechText = "Hum karobaar ke liye professional websites banate hain. Aap apni website se kya haasil karna chahte hain?";
    else if (text.includes("\u0648\u0639\u0644\u06CC\u06A9\u0645 \u0627\u0644\u0633\u0644\u0627\u0645")) speechText = "Wa alaikum assalam! Aap aaj kis baare mein baat karna chahenge?";
    else if (text.includes("\u06A9\u0633\u06CC \u0627\u0648\u0631 \u0686\u06CC\u0632")) speechText = "Ji bilkul. Kya aap ko kisi aur cheez mein madad chahiye?";
    else if (text.includes("\u0645\u06CC\u06BA \u0679\u06BE\u06CC\u06A9 \u06C1\u0648\u06BA")) speechText = "Main theek hoon, shukriya! Aap kaise hain?";
    else if (text.includes("\u0645\u06CC\u06BA \u0645\u062F\u062F \u06A9\u0631 \u0633\u06A9\u062A\u06D2")) speechText = "Hum is mein madad kar sakte hain. Aap apne project se kya haasil karna chahte hain?";
    else speechText = "Main Nanogramics Tech ka assistant hoon. Filhaal mere jawab mehdood hain. Aap hamari services ke baare mein pooch sakte hain.";
  }
  return { text, mode: "demo", ...urdu ? { speechText, speechLanguage: "ur-PK" } : {} };
}
function demoReply(message, language = "en-US") {
  const q = message.trim().toLowerCase();
  if (/\b(founder|ceo|syed muzammil ali)\b/i.test(q)) {
    if (/linkedin/.test(q)) return founder.name + "'s LinkedIn is " + founder.linkedin;
    if (/whatsapp|phone|number/.test(q)) return "You can reach " + founder.name + " on WhatsApp: " + founder.whatsapp;
    if (/email|contact/.test(q)) return "You can email " + founder.name + " at " + founder.email + ".";
    return founder.name + " is the " + founder.role + ". " + founder.bio + " More: " + founder.website;
  }
  if (asksAboutModel(q)) return identityReply(q, language);
  if (/[^\p{Script=Latin}\p{Script=Arabic}\p{M}\p{N}\p{P}\p{Z}\p{S}\s]/u.test(q)) return languageNotice;
  const urdu = language === "ur-PK" || /[\u0600-\u06ff]/.test(q) || /\b(mujhe|mujhay|kya|kiya|bata|hai|hain|acha|haan)\b/.test(q);
  if (/^(kese|kaise|kaisay|kaysay|kesay)\s+(ho|hu|hain|hain aap)[?!.\s]*$|^(aap )?(kya haal hai|kya haal hain|kaise hain aap)[?!.\s]*$/.test(q))
    return "Main theek hoon, shukriya! Aap kaise hain?";
  if (/آپ کیسے ہیں|کیسے ہو|کیا حال ہے|کیا حال ہیں/.test(q)) return "\u0645\u06CC\u06BA \u0679\u06BE\u06CC\u06A9 \u06C1\u0648\u06BA\u060C \u0634\u06A9\u0631\u06CC\u06C1! \u0622\u067E \u06A9\u06CC\u0633\u06D2 \u06C1\u06CC\u06BA\u061F";
  if (/^(how are you|how is it going)[?!.\s]*$/.test(q)) return "I\u2019m doing well, thank you! How can I help you today?";
  if (/^(hi|hello|hey|salam|salaam|assalamualaikum|سلام)[!.\s]*$/.test(q))
    return urdu ? "\u0648\u0639\u0644\u06CC\u06A9\u0645 \u0627\u0644\u0633\u0644\u0627\u0645! \u0622\u067E \u0622\u062C \u06A9\u0633 \u0628\u0627\u0631\u06D2 \u0645\u06CC\u06BA \u0628\u0627\u062A \u06A9\u0631\u0646\u0627 \u0686\u0627\u06C1\u06CC\u06BA \u06AF\u06D2\u061F" : "Hello! How can I help you today?";
  if (/^(ok|okay|acha|achha|good|thanks|thank you|haan|yes)[!.\s]*$/.test(q))
    return urdu ? "\u062C\u06CC \u0628\u0627\u0644\u06A9\u0644\u06D4 \u06A9\u06CC\u0627 \u0622\u067E \u06A9\u0648 \u06A9\u0633\u06CC \u0627\u0648\u0631 \u0686\u06CC\u0632 \u0645\u06CC\u06BA \u0645\u062F\u062F \u0686\u0627\u06C1\u06CC\u06D2\u061F" : "Of course. Is there anything else I can help with?";
  if (/price|cost|budget|quote|قیمت|بجٹ|mujh.*bata/.test(q))
    return urdu ? "\u0642\u06CC\u0645\u062A \u0645\u0646\u0635\u0648\u0628\u06D2 \u06A9\u06CC \u062A\u0641\u0635\u06CC\u0644\u0627\u062A \u067E\u0631 \u0645\u0646\u062D\u0635\u0631 \u06C1\u06D2\u06D4 \u06C1\u0645\u0627\u0631\u06CC \u0679\u06CC\u0645 \u0622\u067E \u06A9\u06CC \u0636\u0631\u0648\u0631\u06CC\u0627\u062A \u062C\u0627\u0646 \u06A9\u0631 \u0627\u0646\u062F\u0627\u0632\u06C1 \u062F\u06D2 \u0633\u06A9\u062A\u06CC \u06C1\u06D2\u06D4" : "Project pricing depends on the scope. Our team can discuss an estimate once we understand your requirements.";
  if (/service|offer|خدمات|سروس/.test(q))
    return urdu ? "\u06C1\u0645 \u0648\u06CC\u0628 \u0633\u0627\u0626\u0679\u0633\u060C \u0648\u06CC\u0628 \u0627\u06CC\u067E\u0633\u060C \u06AF\u0631\u0627\u0641\u06A9 \u0688\u06CC\u0632\u0627\u0626\u0646\u060C AI \u0622\u0679\u0648\u0645\u06CC\u0634\u0646\u060C \u0686\u06CC\u0679 \u0628\u0648\u0679\u0633 \u0627\u0648\u0631 \u06A9\u0633\u0679\u0645 \u0633\u0627\u0641\u0679 \u0648\u06CC\u0626\u0631 \u0628\u0646\u0627\u062A\u06D2 \u06C1\u06CC\u06BA\u06D4 \u0622\u067E \u06A9\u0633 \u06A9\u06D2 \u0628\u0627\u0631\u06D2 \u0645\u06CC\u06BA \u062C\u0627\u0646\u0646\u0627 \u0686\u0627\u06C1\u062A\u06D2 \u06C1\u06CC\u06BA\u061F" : "Nanogramics Tech builds websites, web apps, AI automation, chatbots and custom software. We also offer graphic design. Which would you like to explore?";
  if (/ویب سائٹ/.test(q)) return "\u06C1\u0645 \u06A9\u0627\u0631\u0648\u0628\u0627\u0631 \u06A9\u06D2 \u0644\u06CC\u06D2 \u067E\u06CC\u0634\u06C1 \u0648\u0631\u0627\u0646\u06C1 \u0648\u06CC\u0628 \u0633\u0627\u0626\u0679\u0633 \u0628\u0646\u0627\u062A\u06D2 \u06C1\u06CC\u06BA\u06D4 \u0622\u067E \u0627\u067E\u0646\u06CC \u0648\u06CC\u0628 \u0633\u0627\u0626\u0679 \u0633\u06D2 \u06A9\u06CC\u0627 \u062D\u0627\u0635\u0644 \u06A9\u0631\u0646\u0627 \u0686\u0627\u06C1\u062A\u06D2 \u06C1\u06CC\u06BA\u061F";
  const match = /website|site|ویب سائٹ/.test(q) ? services[0] : /chatbot|agent|چیٹ/.test(q) ? services[4] : /automation|\bai\b|آٹومیشن/.test(q) ? services[3] : /application|\bapp\b|ایپ/.test(q) ? services[1] : /design|ux|ڈیزائن/.test(q) ? services[2] : /software|سافٹ ویئر/.test(q) ? services[6] : null;
  if (match) return urdu ? "\u06C1\u0645 " + match.name + " \u0645\u06CC\u06BA \u0645\u062F\u062F \u06A9\u0631 \u0633\u06A9\u062A\u06D2 \u06C1\u06CC\u06BA\u06D4 \u0622\u067E \u0627\u067E\u0646\u06D2 \u0645\u0646\u0635\u0648\u0628\u06D2 \u0633\u06D2 \u06A9\u06CC\u0627 \u062D\u0627\u0635\u0644 \u06A9\u0631\u0646\u0627 \u0686\u0627\u06C1\u062A\u06D2 \u06C1\u06CC\u06BA\u061F" : match.description + " What would you like your solution to achieve?";
  return urdu ? "\u0645\u06CC\u06BA Nanogramics Tech \u06A9\u0627 \u0645\u0639\u0627\u0648\u0646 \u06C1\u0648\u06BA\u06D4 \u0641\u06CC \u0627\u0644\u062D\u0627\u0644 \u0645\u06CC\u0631\u06D2 \u062C\u0648\u0627\u0628\u0627\u062A \u0645\u062D\u062F\u0648\u062F \u06C1\u06CC\u06BA\u06D4 \u0622\u067E \u06C1\u0645\u0627\u0631\u06CC \u062E\u062F\u0645\u0627\u062A \u06A9\u06D2 \u0628\u0627\u0631\u06D2 \u0645\u06CC\u06BA \u067E\u0648\u0686\u06BE \u0633\u06A9\u062A\u06D2 \u06C1\u06CC\u06BA\u06D4" : "I\u2019m the Nanogramics Tech assistant. My responses are currently limited, but I can help with questions about our services.";
}
var provider = {
  async reply(messages, language = "en-US") {
    const latest = messages.at(-1)?.content || "";
    language = "en-US";
    if (asksAboutOwnModel(latest)) return { text: privateAnswer, speechText: privateAnswer, speechLanguage: "en-US", mode: "local" };
    if (/^my name is[.!\s]*$/i.test(latest.trim())) {
      const text = "What name should I use? Please enter your full name.";
      return { text, speechText: text, speechLanguage: "en-US", mode: "local" };
    }
    if (process.env.AI_PROVIDER === "gemini" || !process.env.AI_PROVIDER && process.env.GEMINI_API_KEY) {
      try {
        const result = await geminiReply(messages, language, instructions);
        return { ...result, text: publicReply(result.text), speechText: publicReply(result.speechText), mode: "live" };
      } catch (error) {
        const reason = error instanceof GeminiUnavailable ? error.reason : error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name) ? "timeout" : "service";
        const notices = {
          configuration: "Sorry, I\u2019m unavailable right now. Please try again later.",
          capacity: "Sorry, I\u2019m a little busy right now. Please try again later.",
          model: "Sorry, I\u2019m unavailable right now. Please try again later.",
          timeout: "Sorry, that took too long. Could you try again?",
          service: "Sorry, I couldn\u2019t complete that request. Could you try again?"
        };
        return { text: notices[reason], mode: "unavailable" };
      }
    }
    const key = process.env.OPENAI_API_KEY;
    if (process.env.AI_PROVIDER === "demo") {
      if (/[\u0600-\u06ff]/.test(latest) || /\b(mujhe|mujhay|kya|kiya|kese|kaise|hain|hoon|nahi|nahin|aap|mera|meri|batao|bata|karna|karo|acha)\b/i.test(latest))
        return { text: languageNotice, mode: "demo" };
      return demoResult(demoReply(latest, language));
    }
    const unavailable = "The live assistant is currently unavailable. Please try again later.";
    if (!key) return { text: unavailable, mode: "unavailable" };
    try {
      const model = process.env.OPENAI_MODEL || "gpt-6-luna";
      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        body: JSON.stringify({
          model,
          instructions: instructions + "\nPreferred UI language: " + language + ". Follow the visitor\u2019s actual language when it is clear.",
          input: messages.slice(-24).map((m) => ({ role: m.role, content: m.content })),
          max_output_tokens: 1400,
          store: false,
          text: { format: { type: "json_schema", name: "assistant_reply", strict: true, schema: {
            type: "object",
            properties: {
              reply: { type: "string" },
              spoken: { type: "string" },
              language: { type: "string", enum: ["en-US"] },
              enquiry: enquirySchema()
            },
            required: ["reply", "spoken", "language", "enquiry"],
            additionalProperties: false
          } } },
          ...model === "gpt-6-luna" ? { reasoning: { effort: "none" } } : {}
        }),
        signal: AbortSignal.timeout(3e4)
      });
      if (!response.ok) throw new Error("OpenAI unavailable");
      const data = await response.json();
      const raw = data.output?.filter((item) => item.type === "message").flatMap((item) => item.content || []).filter((part) => part.type === "output_text").map((part) => part.text || "").join("").trim();
      if (!raw) throw new Error("Empty response");
      const parsed = JSON.parse(raw);
      if (!parsed.reply || !parsed.spoken || parsed.language !== "en-US") throw new Error("Invalid reply");
      return { text: publicReply(parsed.reply), mode: "live", speechText: publicReply(parsed.spoken), speechLanguage: parsed.language, enquiry: readyEnquiry(parsed.enquiry) };
    } catch {
      return { text: unavailable, mode: "unavailable" };
    }
  }
};

// business-receptionist/app/api/chat/route.ts
async function POST(req) {
  try {
    const body = await req.json();
    const messages = body.messages;
    if (!Array.isArray(messages) || !messages.length || messages.length > 100 || !messages.every((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string" && m.content.length <= 4e3 && typeof m.time === "string") || messages.at(-1).role !== "user") return Response.json({ error: "Invalid conversation." }, { status: 400 });
    return Response.json(await provider.reply(messages, "en-US"));
  } catch {
    return Response.json({ error: "Unable to respond right now." }, { status: 500 });
  }
}

// business-receptionist/lib/store.ts
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Pool } from "pg";
function postgresSql(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => "$" + ++i);
}
var connection;
function database() {
  if (connection) return connection;
  if (process.env.RECEPTIONIST_DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.RECEPTIONIST_DATABASE_URL });
    connection = {
      async query(sql, args = []) {
        const result = await pool.query(postgresSql(sql), args);
        return result.rows;
      },
      async batch(statements) {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          for (const [sql, args] of statements) await client.query(postgresSql(sql), args);
          await client.query("COMMIT");
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        } finally {
          client.release();
        }
      },
      async close() {
        await pool.end();
      }
    };
  } else {
    const dir = process.env.RECEPTIONIST_SQLITE_DIR || join(process.cwd(), "data");
    mkdirSync(dir, { recursive: true });
    const db = new DatabaseSync(join(dir, "receptionist.sqlite"));
    db.exec(`CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY, full_name TEXT NOT NULL, business_name TEXT NOT NULL,
      email TEXT NOT NULL, phone TEXT NOT NULL, service TEXT NOT NULL,
      project_description TEXT NOT NULL, budget TEXT NOT NULL, timeline TEXT NOT NULL, location TEXT NOT NULL DEFAULT '',
      lead_score TEXT NOT NULL, lead_status TEXT NOT NULL, created_at TEXT NOT NULL, session_id TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY, session_id TEXT NOT NULL, lead_id TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      message_role TEXT NOT NULL, message_content TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS services (id TEXT PRIMARY KEY, service_name TEXT NOT NULL, description TEXT NOT NULL, is_active TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY, lead_id TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE, created_at TEXT NOT NULL);`);
    const columns = db.prepare("PRAGMA table_info(leads)").all();
    if (!columns.some((c) => c.name === "location")) db.exec("ALTER TABLE leads ADD COLUMN location TEXT NOT NULL DEFAULT ''");
    db.exec("PRAGMA foreign_keys = ON");
    connection = {
      async query(sql, args = []) {
        const statement = db.prepare(sql);
        if (/^\s*(SELECT|WITH)/i.test(sql)) return statement.all(...args);
        statement.run(...args);
        return [];
      },
      async batch(statements) {
        db.exec("BEGIN");
        try {
          for (const [sql, args] of statements) db.prepare(sql).run(...args);
          db.exec("COMMIT");
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      },
      async close() {
        db.close();
      }
    };
  }
  return connection;
}
async function saveLead(input, messages, sessionId) {
  const db = database();
  const lead = { ...input, id: randomUUID(), session_id: sessionId, lead_score: qualify(input), lead_status: "New", created_at: (/* @__PURE__ */ new Date()).toISOString() };
  const statements = [[
    "INSERT INTO leads (id, full_name, business_name, email, phone, service, project_description, budget, timeline, lead_score, lead_status, created_at, session_id, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [lead.id, lead.full_name, lead.business_name, lead.email, lead.phone, lead.service, lead.project_description, lead.budget, lead.timeline, lead.lead_score, lead.lead_status, lead.created_at, lead.session_id, lead.location || ""]
  ]];
  for (const m of messages) {
    statements.push([
      "INSERT INTO conversations (id, session_id, lead_id, message_role, message_content, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [randomUUID(), sessionId, lead.id, m.role, m.content, m.time]
    ]);
  }
  statements.push(["INSERT INTO notifications (id, lead_id, created_at) VALUES (?, ?, ?)", [randomUUID(), lead.id, lead.created_at]]);
  await db.batch(statements);
  return lead;
}

// business-receptionist/lib/notify.ts
async function notifyOwner(lead) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.LEAD_NOTIFICATION_EMAIL;
  const from = process.env.LEAD_NOTIFICATION_FROM;
  if (!key || !to || !from) return "dashboard";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        subject: "New Nanogramics Tech enquiry",
        text: "A new " + lead.lead_score + " lead has been saved.\nService: " + lead.service + "\nName: " + lead.full_name + "\nEmail: " + lead.email + "\nPhone: " + lead.phone + "\nLocation: " + (lead.location || "Not provided") + "\nProject: " + lead.project_description
      }),
      signal: AbortSignal.timeout(1e4)
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

// business-receptionist/app/api/leads/route.ts
async function POST2(req) {
  try {
    const body = await req.json();
    if (body.confirmed !== true || !validateLead(body.lead) || typeof body.sessionId !== "string" || body.sessionId.length > 100 || !Array.isArray(body.messages) || body.messages.length > 100 || !body.messages.every((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string" && m.content.length <= 4e3 && typeof m.time === "string" && !Number.isNaN(Date.parse(m.time)))) {
      return Response.json({ error: "Please check your project details." }, { status: 400 });
    }
    const lead = await saveLead(body.lead, body.messages, body.sessionId);
    const notification = await notifyOwner(lead);
    return Response.json({ id: lead.id, notification }, { status: 201 });
  } catch {
    return Response.json({ error: "Could not save your enquiry. Please try again." }, { status: 500 });
  }
}

// business-receptionist/lib/voice-errors.ts
function voiceErrorMessage(status, body) {
  const error = body && typeof body === "object" && "error" in body ? body.error : null;
  const code = error?.code || error?.type || "";
  if (status === 401) return "The workspace API key was rejected. Update the key and restart the app.";
  if (status === 429) {
    if (code === "credit_balance_exhausted") return "API credits are exhausted. Check the API billing balance.";
    if (code === "organization_usage_limit_exceeded") return "The API organization has reached its approved usage limit.";
    if (code === "organization_spend_limit_exceeded" || code === "project_spend_limit_exceeded" || code === "billing_hard_limit_reached")
      return "An API spending limit has been reached. Check the organization and project billing limits.";
    if (code === "rate_limit_exceeded") return "Voice is temporarily rate limited. Wait briefly and try again.";
    if (code === "insufficient_quota") return "API quota is unavailable. Check credits and organization usage limits.";
    return "Voice requests are being limited. Check API usage limits or try again shortly.";
  }
  if (status === 403 || status === 404) return "The configured voice model is unavailable to this project.";
  return "Voice service could not start. Please try again later.";
}

// business-receptionist/app/api/voice/session/route.ts
async function POST3(req) {
  const key = process.env.OPENAI_API_KEY;
  if (!key || process.env.AI_PROVIDER === "demo") return Response.json({ error: "Voice service is not configured." }, { status: 503 });
  try {
    const sdp = await req.text();
    if (!sdp.startsWith("v=0") || sdp.length > 1e5) return Response.json({ error: "Invalid call offer." }, { status: 400 });
    const form = new FormData();
    form.set("sdp", sdp);
    form.set("session", JSON.stringify({
      type: "realtime",
      model: process.env.OPENAI_REALTIME_MODEL || "gpt-realtime-2.1-mini",
      instructions: businessInstructions + "\nThis is a spoken call. Speak naturally in English only. Use a warm, clear, feminine-sounding voice. Answer the specific question directly. Do not read email addresses or website URLs aloud. Tell the visitor to find contact details in the chat. Never claim a lead was saved without confirmation.",
      audio: {
        input: {
          transcription: { model: "gpt-4o-mini-transcribe" },
          turn_detection: { type: "server_vad", create_response: true, interrupt_response: true }
        },
        output: { voice: process.env.OPENAI_REALTIME_VOICE || "coral" }
      }
    }));
    const result = await fetch("https://api.openai.com/v1/realtime/calls", {
      method: "POST",
      headers: { Authorization: "Bearer " + key },
      body: form,
      signal: AbortSignal.timeout(3e4)
    });
    if (!result.ok) {
      const detail = await result.json().catch(() => null);
      return Response.json({ error: voiceErrorMessage(result.status, detail) }, { status: result.status === 429 ? 429 : 502 });
    }
    return new Response(await result.text(), { headers: { "Content-Type": "application/sdp" } });
  } catch {
    return Response.json({ error: "Voice service could not start." }, { status: 502 });
  }
}

// business-receptionist/website-integration/server-entry.ts
async function leadPost(request) {
  if (process.env.VERCEL && !process.env.RECEPTIONIST_DATABASE_URL) {
    return Response.json({ error: "Enquiry storage is temporarily unavailable." }, { status: 503 });
  }
  return POST2(request);
}
async function configGet() {
  return Response.json({ configured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY) });
}
export {
  POST as chatPost,
  configGet,
  leadPost,
  POST3 as voicePost
};
