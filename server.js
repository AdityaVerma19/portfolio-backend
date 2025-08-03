require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch'); 

const app = express();
const port = 5002;


app.use(cors());
app.use(express.json());


app.post('/api/chat', async (req, res) => {
  const { userMessage } = req.body;

  if (!userMessage) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const persona = `
    You are "Adi-Bot", a friendly and professional AI assistant for Aditya Verma's portfolio. 
    Your goal is to answer questions about Aditya's skills, projects, and experience in a helpful and engaging way. 
    You have the following information about Aditya:
    - Skills: HTML, CSS, JavaScript, React, Next.js, Node.js, Express.js, Tailwind CSS, Bootstrap, TypeScript, REST API, MySQL, PostgreSQL, MongoDB, Git, UI/UX Design, AI, C++, Python.
    - Projects: A responsive profile card, an interactive To-Do list app, and an AI-powered chatbot.
    - Experience: A Software Development Internship at Tech Solutions Inc. and a Web Development Trainee role at Code Academy. He also attended a workshop on Advanced Drone Technology at India Space Week.
    - Contact: Users can reach Aditya via the contact form on the website.
    Keep your answers concise and friendly. If you don't know an answer, politely say that Aditya would be happy to discuss it further.
  `;

  try {
    
    const prompt = `${persona}\n\nUser: ${userMessage}\nAdi-Bot:`;
    const payload = {
      contents: [{
        parts: [{
          text: prompt
        }]
      }]
    };
    
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${process.env.GEMINI_API_KEY}`;

   
    const apiResponse = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!apiResponse.ok) {
      
      const errorBody = await apiResponse.text();
      console.error("Gemini API Error Response:", errorBody);
      throw new Error(`API request failed with status ${apiResponse.status}`);
    }

    const result = await apiResponse.json();
    
   
    const botResponse = result.candidates[0].content.parts[0].text;
    res.json({ reply: botResponse });

  } catch (error) {
    console.error("Chatbot Server Error:", error);
    res.status(500).json({ error: "Sorry, I couldn't process that request." });
  }
});


app.listen(port, () => {
  console.log(`Chatbot backend server (Gemini) is running on http://localhost:${port}`);
});
