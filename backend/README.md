# AI service setup (Cloudflare Worker)
1. Create an API key at https://console.anthropic.com (API use is billed). Set a spending limit.
2. In this folder run:

       npx wrangler login
       npx wrangler deploy worker.js --name reviewer-ai --compatibility-date 2026-12-01 --var ALLOWED_ORIGIN:https://USERNAME.github.io
       npx wrangler secret put ANTHROPIC_API_KEY --name reviewer-ai
       npx wrangler secret put ACCESS_CODE --name reviewer-ai

   ALLOWED_ORIGIN is the origin only: no repository path and no final slash.
   ACCESS_CODE is a long random passphrase you choose.
3. In the website's Question Generator, choose "AI service" and enter the Worker address and access code.

Never put the API key in the website files or commit it. Anyone with the access code can spend your credit.
