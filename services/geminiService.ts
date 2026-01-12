import { GoogleGenAI } from "@google/genai";
import { Customer, EnrichedInvoice, RiskLevel } from "../types";

// The API Key is required for AI features.
// It is injected via the environment variable process.env.API_KEY.
const getClient = () => {
  const apiKey = process.env.API_KEY || ''; 
  if (!apiKey) {
    console.warn("API Key not found in environment. AI features will not work.");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateCollectionEmail = async (
  customer: Customer,
  overdueInvoices: EnrichedInvoice[],
  tone: 'Polite' | 'Firm' | 'Urgent'
): Promise<{ subject: string; body: string }> => {
  try {
    const ai = getClient();
    const totalOverdue = overdueInvoices.reduce((sum, inv) => sum + (inv.invoice_amount - inv.amount_paid), 0);
    const oldestInvoice = overdueInvoices.sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())[0];
    
    // Fallback if no overdue invoices but user requested generation
    const daysOverdue = oldestInvoice ? oldestInvoice.days_overdue : 0;
    const invoiceCount = overdueInvoices.length;

    const prompt = `
      You are an expert Accounts Receivable specialist.
      Write a collections email to a customer.
      
      Customer Name: ${customer.customer_name}
      Total Overdue Amount: ${totalOverdue.toFixed(2)} ${overdueInvoices[0]?.currency || 'USD'}
      Number of Overdue Invoices: ${invoiceCount}
      Oldest Invoice Days Overdue: ${daysOverdue} days
      Customer Risk Level: ${customer.risk_level}
      
      Tone: ${tone}
      
      Tone Guidelines:
      - Polite: Friendly reminder, value the relationship, helpful.
      - Firm: Professional, direct, asking for specific payment timeline.
      - Urgent: Strong, mentioning potential service suspension or escalation (if high risk), serious.

      Output JSON format:
      {
        "subject": "The email subject line",
        "body": "The email body text (use plain text with newlines)"
      }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Error generating email:", error);
    return {
      subject: "Error generating email",
      body: "Could not generate email at this time. Please check your API key configuration."
    };
  }
};