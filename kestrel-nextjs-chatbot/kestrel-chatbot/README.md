# Kestrel — General-Purpose AI Chatbot

A clean, editorial-grade AI chatbot built with **Next.js (App Router)**, **React**, **Tailwind CSS**, and the **Google Gemini API**.

## Features

- **General-purpose Q&A** across technical, creative, and everyday topics
- **Explain like I'm 5**, **real-world examples**, and **short summaries** guided by a tailored system prompt
- **Conversation memory** within each chat thread for seamless follow-up questions
- **Persistent chat history** stored locally in the browser with a **New chat** workflow
- **Markdown rendering** with GFM tables, lists, blockquotes, and copyable code blocks
- **Secure API key handling** via server-side Next.js Route Handlers and environment variables

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure your API key**

   Copy `.env.example` to `.env.local` and add your Google Gemini API key:

   ```bash
   cp .env.example .env.local
   ```

   ```env
   GEMINI_API_KEY=your_actual_api_key
   GEMINI_MODEL=gemini-2.5-flash
   ```

3. **Run the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.
