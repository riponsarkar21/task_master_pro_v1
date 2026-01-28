<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# TaskMaster Pro

A comprehensive task management application with AI-powered features, user management, goal tracking, and document management.

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the example environment file and set your API keys:
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` and add your Gemini API key and Supabase credentials
3. Run the app:
   ```bash
   npm run dev
   ```

## Deploy to Vercel

This application is ready for deployment to Vercel. Follow these steps:

1. Push your code to a GitHub repository
2. Sign up for a free account at [Vercel](https://vercel.com)
3. Connect your GitHub repository to Vercel
4. Add your environment variables in the Vercel dashboard:
   - `GEMINI_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
5. Vercel will automatically build and deploy your application

Your app will be available at a URL like `https://taskmaster-pro-git-main-yourusername.vercel.app`
