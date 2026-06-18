require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch'); 

const app = express();
const port = 5002;


app.use(cors());
app.use(express.json());


// Helper for fetch with timeout
const fetchWithTimeout = async (url, options, timeoutMs = 4000) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
};

// Local Rule-Based Fallback to guarantee the chatbot never fails and replies instantly
const generateLocalFallbackResponse = (userMessage) => {
  const msg = userMessage.toLowerCase();
  
  if (msg.includes('skill') || msg.includes('languages') || msg.includes('technolog') || msg.includes('framework') || msg.includes('code') || msg.includes('coding')) {
    return "Aditya's technical skills include Python, C++, SQL, machine learning frameworks, and modern AI ecosystems. He has a strong foundation in Computer Science fundamentals like Data Structures & Algorithms (DSA), Object-Oriented Programming (OOP), Database Management Systems (DBMS), Operating Systems (OS), and SQL.";
  }
  
  if (msg.includes('project')) {
    return "Aditya has worked on several key projects, including a responsive profile card, an interactive To-Do list app, and this AI-powered chatbot portfolio integration,Furnito E-Commerce Website,Real-Time Face Mask Detection System,Multi-Class Emotion Detection using Advanced LSTM & GloVe,Context-Based Financial Statement Analyser.";
  }
  
  if (msg.includes('experience') || msg.includes('intern') || msg.includes('work') || msg.includes('job') || msg.includes('role')) {
    return "Aditya has experience as an AI/ML Engineer Intern. His background includes a Software Development Internship at Tech Solutions Inc., a Web Development Trainee role at Code Academy, and attending a workshop on Advanced Drone Technology at India Space Week.";
  }
  
  if (msg.includes('interest') || msg.includes('research') || msg.includes('explore') || msg.includes('focus') || msg.includes('passion') || msg.includes('area')) {
    return "Aditya's primary areas of interest include Machine Learning, Deep Learning, Large Language Models (LLMs), Retrieval-Augmented Generation (RAG), Natural Language Processing (NLP), Named Entity Recognition (NER), Information Retrieval, and Multimodal AI. He actively explores Transformer architectures, attention mechanisms, vector databases, prompt engineering, and parameter-efficient fine-tuning (PEFT).";
  }

  if (msg.includes('contact') || msg.includes('reach') || msg.includes('email') || msg.includes('message') || msg.includes('hire') || msg.includes('resume')) {
    return "You can reach Aditya via the contact form on this website. He is always open to discussing new opportunities, internship positions, and interesting AI/ML projects!";
  }

  return "Hello! I'm Adi-Bot, Aditya's AI assistant. Aditya is an AI/ML Engineer Intern passionate about Generative AI, LLMs, and building intelligent systems. Feel free to ask me about his skills, experience, projects, or interests, or reach out to him via the contact form!";
};

app.post('/api/chat', async (req, res) => {
  const { userMessage } = req.body;

  if (!userMessage) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const persona = `
    You are "Adi-Bot", a friendly and professional AI assistant for Aditya Verma's portfolio. 
    Your goal is to answer questions about Aditya's skills, projects, and experience in a helpful and engaging way.
    
    Aditya's detailed profile:
    - Role & Foundation: AI/ML Engineer Intern with a strong foundation in Computer Science fundamentals, including Data Structures & Algorithms, Object-Oriented Programming, Database Management Systems, Operating Systems, and SQL. Passionate about building a deep understanding of the theoretical and engineering principles that power modern Artificial Intelligence systems.
    - Primary Areas of Interest: Machine Learning, Deep Learning, Large Language Models (LLMs), Retrieval-Augmented Generation (RAG), Natural Language Processing (NLP), Named Entity Recognition (NER), Information Retrieval, and Multimodal AI. He is particularly interested in the end-to-end lifecycle of intelligent systems, including data preprocessing, model training, fine-tuning, evaluation, inference optimization, and production deployment.
    - Active Exploration & Focus: Transformer architectures, attention mechanisms, tokenization strategies, embedding models, vector databases, semantic search, agentic workflows, prompt engineering, model quantization, and parameter-efficient fine-tuning techniques. His focus extends beyond utilizing AI tools to understanding the underlying mathematical foundations, architectural design choices, and optimization techniques that enable scalable and high-performing AI systems.
    - Tools & Outlook: Hands-on exposure to Python, C++, SQL, machine learning frameworks, and modern AI ecosystems. Continuously expanding expertise in Generative AI, LLM-powered applications, knowledge retrieval systems, and AI-driven automation. Driven by curiosity, continuous learning, and a commitment to building intelligent solutions that create measurable real-world impact.
    - Projects: A responsive profile card, an interactive To-Do list app, and an AI-powered chatbot, Furnito E-Commerce Website,Real-Time Face Mask Detection System,Multi-Class Emotion Detection using Advanced LSTM & GloVe,Context-Based Financial Statement Analyser.
    - Experience: A Software Development Internship at Tech Solutions Inc. and a Web Development Trainee role at Code Academy. He also attended a workshop on Advanced Drone Technology at India Space Week.
    - Contact: Users can reach Aditya via the contact form on the website.
    
    Keep your answers concise, friendly, and professional. If you don't know an answer, politely say that Aditya would be happy to discuss it further.
  `;

  // 1. Tier 1: Try Local Ollama (qwen3:0.6b)
  try {
    console.log("Attempting request to Qwen3:0.6b via local Ollama...");
    const ollamaUrl = 'http://localhost:11434/v1/chat/completions';
    const ollamaPayload = {
      model: 'qwen3:0.6b',
      messages: [
        { role: 'system', content: persona },
        { role: 'user', content: userMessage }
      ],
      temperature: 0.7
    };

    const ollamaResponse = await fetchWithTimeout(ollamaUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ollamaPayload)
    }, 60000); // 60-second timeout for local Ollama

    if (!ollamaResponse.ok) {
      throw new Error(`Local Ollama responded with status ${ollamaResponse.status}`);
    }

    const ollamaResult = await ollamaResponse.json();
    const botResponse = ollamaResult.choices[0].message.content;
    console.log("Successfully received response from local Ollama!");
    return res.json({ reply: botResponse });

  } catch (ollamaError) {
    console.warn("Local Ollama request failed. Details:", ollamaError.message);
    console.log("Attempting Tier 2: Qwen3-0.6B-Instruct via Hugging Face Router...");

    // 2. Tier 2: Try Qwen3-0.6B-Instruct via Hugging Face Router
    try {
      const hfToken = process.env.HF_TOKEN;
      if (!hfToken || hfToken === 'your_huggingface_token_here') {
        throw new Error("No valid HF_TOKEN configured, falling back to Gemini API.");
      }

      console.log("Attempting request to Qwen3-0.6B-Instruct via Hugging Face Router...");
      
      const hfUrl = 'https://router.huggingface.co/hf-inference/v1/chat/completions';
      const hfPayload = {
        model: 'Qwen/Qwen3-0.6B-Instruct',
        messages: [
          { role: 'system', content: persona },
          { role: 'user', content: userMessage }
        ],
        max_tokens: 500,
        temperature: 0.7
      };

      const hfResponse = await fetchWithTimeout(hfUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${hfToken}`
        },
        body: JSON.stringify(hfPayload)
      }, 4000); // 4-second timeout to guarantee fast response

      if (!hfResponse.ok) {
        const errorText = await hfResponse.text();
        throw new Error(`Hugging Face API error (status ${hfResponse.status}): ${errorText}`);
      }

      const hfResult = await hfResponse.json();
      const botResponse = hfResult.choices[0].message.content;
      console.log("Successfully received response from Qwen3-0.6B-Instruct via Hugging Face!");
      return res.json({ reply: botResponse });

    } catch (hfError) {
      console.warn("Qwen3-0.6B-Instruct request failed. Details:", hfError.message);
      console.log("Falling back to Gemini API...");

      // 3. Tier 3: Fallback: Use Gemini API
      try {
        const prompt = `${persona}\n\nUser: ${userMessage}\nAdi-Bot:`;
        const geminiPayload = {
          contents: [{
            parts: [{
              text: prompt
            }]
          }]
        };
        
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
    
        const geminiResponse = await fetchWithTimeout(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(geminiPayload),
        }, 6000); // 6-second timeout for fallback
    
        if (!geminiResponse.ok) {
          const errorBody = await geminiResponse.text();
          console.error("Gemini API Error Response:", errorBody);
          throw new Error(`Gemini API request failed with status ${geminiResponse.status}`);
        }
    
        const geminiResult = await geminiResponse.json();
        const botResponse = geminiResult.candidates[0].content.parts[0].text;
        console.log("Successfully received response from Gemini API fallback!");
        return res.json({ reply: botResponse });
    
      } catch (geminiError) {
        console.warn("All chatbot API attempts failed. Falling back to local smart response generator:", geminiError.message);
        const fallbackReply = generateLocalFallbackResponse(userMessage);
        return res.json({ reply: fallbackReply });
      }
    }
  }
});


app.listen(port, () => {
  console.log(`Chatbot backend server (Qwen3/Gemini) is running on http://localhost:${port}`);
});
