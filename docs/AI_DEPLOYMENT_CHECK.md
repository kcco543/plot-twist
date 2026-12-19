# Enable and verify AI on Vercel

Production and preview are distinct environments. Do not put provider keys in Git, browser storage, NEXT_PUBLIC variables or a chat message. In Vercel → plot-twist → Settings → Environment Variables, enter the keys directly, for the environment(s) being tested.

- Text: use GEMINI_API_KEY alone (defaults to Gemini 3.1 Flash-Lite), or explicitly set TEXT_PROVIDER=gemini to select it when an Anthropic key is also present. GEMINI_TEXT_MODEL optionally overrides the model. Eligible Gemini projects have a free text tier; check availability and data-use terms in AI Studio. This does not enable image generation. Alternatively use ANTHROPIC_API_KEY. If your account uses other model IDs, set ANTHROPIC_MODEL, ANTHROPIC_TALK_MODEL, ANTHROPIC_STORY_MODEL, ANTHROPIC_AUTO_TALK_MODEL to available models.
- Images (choose one): OPENAI_API_KEY and IMAGE_PROVIDER=openai (optionally OPENAI_IMAGE_MODEL); or GEMINI_API_KEY, IMAGE_PROVIDER=gemini and GEMINI_IMAGE_MODEL (choose a generateContent-compatible image model from the official provider docs). Gemini does not support this app's masked region-edit adapter.
- If set, remove AI_DISABLED=1 and make sure AI_MODE is not offline for text.
- Keep beta protection. Configure BETA_ACCESS_CODES and BETA_COOKIE_SECRET if they are absent. To enable images explicitly, set a conservative positive BETA_IMAGES_PER_DAY and BETA_IMAGES_DAILY_LIMIT; e.g. 2 per tester and 8 per site. Check provider billing/spend controls before enabling.
- Redeploy the intended preview or production version. Existing builds do not pick up variable changes.
- Open /api/ai/status: beta.textAvailable and beta.imageAvailable should report true for available services. In the app Settings, unlock with your tester code, then Test connections. Model checks are free and do not guarantee paid generation or available credits.
- With your authorization, create one map from the builder and generate one short dialogue. Confirm the provider response is real, the map is saved, and the result persists on reload. Do not claim live API generation works until these checks pass.

References: https://vercel.com/docs/environment-variables/managing-environment-variables ; https://ai.google.dev/gemini-api/docs/image-generation ; https://ai.google.dev/api/models
