export const EXPERIMENTS = [
  {
    n: 1,
    shortTitle: 'Zero-Shot, One-Shot & Few-Shot Prompting Comparison',
    badge: 'Prompt Engineering',
    tags: ['Zero-Shot', 'One-Shot', 'Few-Shot', 'LLM Classification', 'n8n'],
    statement:
      'Compare zero-shot, one-shot, and few-shot prompting techniques on a chosen Large Language Model (LLM) for a specific text classification task. Analyze accuracy, consistency, and formatting adherence across techniques.',
    deliverables: [
      'Choose a clear text classification task (e.g., customer support ticket routing, sentiment polarity, or spam vs. ham detection) with a consistent test dataset.',
      'Build an n8n workflow that evaluates Zero-Shot, One-Shot, and Few-Shot prompts against the same LLM backend.',
      'Capture the complete n8n Workflow Diagram screenshot and the Execution Output screenshot showing classified results.',
      'Analyze and compare accuracy, output consistency across repeated runs, and JSON/label formatting adherence across all three techniques.',
    ],
    nodes: [
      {
        name: 'Webhook / Manual Trigger Node',
        desc: 'Serves as the entry point to initiate the execution flow when raw text data is submitted for classification analysis.',
      },
      {
        name: 'Edit Fields (Set) Node',
        desc: 'Prepares and formats the input dataset by defining zero-shot, one-shot, and few-shot prompt templates to be evaluated.',
      },
      {
        name: 'Basic LLM Chain / OpenAI Model Node',
        desc: 'Sends the crafted prompts sequentially to the LLM backend to process the text and generate classification responses.',
      },
      {
        name: 'Code / Structured Output Parser Node',
        desc: 'Parses the response payloads, evaluates structural formatting compliance, and logs metrics for comparison.',
      },
    ],
  },
  {
    n: 2,
    shortTitle: 'Automated AI Podcast Prototype (LLM + Voice Synthesis)',
    badge: 'Audio & Voice AI',
    tags: ['LLM Script', 'ElevenLabs / Murf AI', 'TTS API', 'n8n'],
    statement:
      'Build an automated AI podcast prototype combining an LLM for conversational script generation and ElevenLabs or Murf AI for realistic voice synthesis.',
    deliverables: [
      'Accept a topic or source article as input and generate a structured, engaging conversational podcast script using an LLM.',
      'Connect an HTTP Request / TTS node to ElevenLabs or Murf AI API to convert the generated script into realistic spoken audio.',
      'Capture the complete n8n Workflow Diagram and Execution Output showing both the generated script and synthesized audio payload/file.',
      'Document every node clearly in the Node-by-Node Explanation section.',
    ],
    nodes: [
      {
        name: 'Form / Manual Trigger Node',
        desc: 'Captures the podcast topic, tone, and target episode duration to kick off the automated workflow.',
      },
      {
        name: 'Basic LLM Chain / OpenAI Model Node',
        desc: 'Generates a natural conversational podcast script with intro, key talking points, and outro formatted for speech.',
      },
      {
        name: 'Code / Edit Fields Node',
        desc: 'Cleans stage directions and formats the script text into API-ready JSON payload segments for voice synthesis.',
      },
      {
        name: 'HTTP Request Node (ElevenLabs / Murf AI)',
        desc: 'Sends the script to the ElevenLabs or Murf AI text-to-speech endpoint and returns the synthesized MP3/WAV audio output.',
      },
    ],
  },
  {
    n: 3,
    shortTitle: 'Complete AI News Summarizer (Multi-Source Digest)',
    badge: 'Data & Summarization',
    tags: ['RSS / News API', 'Multi-Source', 'LLM Digest', 'n8n'],
    statement:
      'Design and build a complete AI News Summarizer that ingests multi-source news data, synthesizes key points using an LLM, and presents structured digests.',
    deliverables: [
      'Ingest live articles from multiple news sources (e.g., RSS Feed Read nodes, NewsAPI, or HTTP Request nodes) and merge them cleanly.',
      'Deduplicate, clean, and pass article titles/snippets to an LLM chain to synthesize concise, categorized takeaways.',
      'Format the output as a clean structured digest (headline, key points, source link, and category) delivered to email, Slack, Telegram, or structured JSON output.',
      'Include clear n8n Workflow Diagram, Execution Output screenshot, and Node-by-Node Explanation.',
    ],
    nodes: [
      {
        name: 'Schedule / Manual Trigger Node',
        desc: 'Triggers the news aggregation pipeline on demand or on a recurring daily schedule.',
      },
      {
        name: 'RSS Feed Read / HTTP Request Nodes',
        desc: 'Fetches recent headlines and article summaries simultaneously from multiple news feeds or APIs.',
      },
      {
        name: 'Merge & Aggregate / Code Node',
        desc: 'Combines articles from all sources, removes duplicates, and structures the text into a unified context block.',
      },
      {
        name: 'Basic LLM Chain + Output Delivery Node',
        desc: 'Synthesizes key takeaways into a structured daily news digest and outputs or delivers the final summary.',
      },
    ],
  },
  {
    n: 4,
    shortTitle: 'Interactive Learning Path Generator',
    badge: 'EdTech AI',
    tags: ['User Profiling', 'Curriculum Design', 'Structured Schedule', 'n8n'],
    statement:
      'Develop an interactive Learning Path Generator that creates tailored, step-by-step educational curricula and schedules based on user skill levels and objectives.',
    deliverables: [
      'Collect structured learner inputs: target topic/goal, current skill level (Beginner/Intermediate/Advanced), weekly hours available, and timeline.',
      'Prompt an LLM with structured output constraints to build a week-by-week curriculum with milestones, resources, and practice projects.',
      'Verify that changing the user skill level or schedule dynamically adapts the generated roadmap.',
      'Capture the complete n8n Workflow Diagram, Execution Output screenshot, and Node-by-Node Explanation.',
    ],
    nodes: [
      {
        name: 'n8n Form / Webhook Trigger Node',
        desc: 'Collects interactive user inputs including learning goal, current proficiency level, and available weekly study hours.',
      },
      {
        name: 'Edit Fields (Set) Node',
        desc: 'Normalizes user parameters and builds the dynamic prompt context tailored to the learner profile.',
      },
      {
        name: 'AI Agent / Basic LLM Chain Node',
        desc: 'Designs a step-by-step curriculum with weekly modules, learning objectives, curated resources, and hands-on checkpoints.',
      },
      {
        name: 'Structured Output Parser / Respond Node',
        desc: 'Formats the generated learning roadmap into a neat week-by-week schedule and returns it to the user.',
      },
    ],
  },
  {
    n: 5,
    shortTitle: 'Autonomous AI Shopping Assistant',
    badge: 'AI Agents',
    tags: ['AI Agent', 'Catalog Query', 'Tool Calling', 'Recommendations'],
    statement:
      'Build an autonomous AI Shopping Assistant capable of processing user preference inputs, querying product catalogs, and recommending tailored products.',
    deliverables: [
      'Process natural-language user preferences (category, budget, features, brand preferences) via a Chat Trigger or Form/Webhook input.',
      'Attach a product catalog data source (Google Sheets, Airtable, JSON dataset, or HTTP API tool) that the AI Agent queries dynamically.',
      'Generate ranked, tailored product recommendations with clear reasoning, prices, and trade-offs grounded in the catalog data.',
      'Include the complete n8n Workflow Diagram, Execution Output screenshot, and Node-by-Node Explanation.',
    ],
    nodes: [
      {
        name: 'Chat Trigger / Webhook Node',
        desc: 'Receives the shopper query containing preferences such as product type, budget ceiling, and must-have features.',
      },
      {
        name: 'AI Agent Node (with Memory)',
        desc: 'Interprets user intent, decides which catalog filters to apply, and orchestrates tool calls autonomously.',
      },
      {
        name: 'Catalog Tool Node (Google Sheets / HTTP / Code)',
        desc: 'Queries the product catalog dataset to retrieve matching items with specs, ratings, and pricing.',
      },
      {
        name: 'LLM Chat Model + Response Formatter',
        desc: 'Ranks the top matching products and presents personalized recommendations explaining why each item fits the user.',
      },
    ],
  },
];
