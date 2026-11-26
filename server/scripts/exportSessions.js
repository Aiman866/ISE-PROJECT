// Exports Claude Code session transcripts (JSONL) as readable evidence for evidence/ai-sessions/.
// Keeps the human prompts verbatim, the AI's text replies and the human's answers to AI questions;
// drops tool calls/outputs (file contents, test logs) and redacts secrets.
// Usage: node scripts/exportSessions.js <transcript.jsonl> <output.md> "<title>"
const fs = require('fs');

const [input, output, title] = process.argv.slice(2);
if (!input || !output) {
  console.error('Usage: node scripts/exportSessions.js <transcript.jsonl> <output.md> "<title>"');
  process.exit(1);
}

// Secrets must never reach the repository (AGENTS.md §14).
function redact(text) {
  return text
    .replace(/(MONGO_URL|SMTP_PASS|SMTP_USER|ADMIN_PASSWORD|ADMIN_EMAIL|JWT_SECRET)\s*=\s*[^\s"'`]+/g, '$1=<redacted>')
    .replace(/mongodb(\+srv)?:\/\/[^\s"'`)<>]+/g, '<MONGO_URL redacted>')
    .replace(/Aakash12345!?/g, '<admin password redacted>')
    .replace(/i222606@nu\.edu\.pk/gi, '<admin email redacted>')
    .replace(/\b[a-z0-9._%+-]+@gmail\.com\b/gi, '<gmail address redacted>')
    .replace(/what the fuck/gi, 'what the [expletive]')
    .replace(/all the shit/gi, 'all the [word masked]');
}

const entries = [];
for (const line of fs.readFileSync(input, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  let e;
  try {
    e = JSON.parse(line);
  } catch {
    continue;
  }
  if (e.isSidechain || e.isMeta || !e.message) continue;
  const content = e.message.content;
  if (e.type === 'user') {
    if (typeof content === 'string') {
      const t = content.trim();
      if (!t || /^<(command-|local-command|system-reminder|task-notification)/.test(t) || t.includes('[Request interrupted')) continue;
      if (t.startsWith('This session is being continued from a previous conversation')) {
        entries.push({ ts: e.timestamp, role: 'Context', text: '(Context window full: the session continued from an automatic summary of the earlier conversation.)' });
        continue;
      }
      entries.push({ ts: e.timestamp, role: 'Human', text: t });
    } else if (Array.isArray(content)) {
      for (const part of content) {
        if (part.type === 'text' && part.text.trim() && !/^<(system-reminder|task-notification)/.test(part.text.trim())) {
          entries.push({ ts: e.timestamp, role: 'Human', text: part.text.trim() });
        }
        if (part.type === 'tool_result') {
          const t = typeof part.content === 'string' ? part.content : JSON.stringify(part.content);
          const m = t.match(/Your questions have been answered: (.*?)(\. You can now continue|$)/s);
          if (m) entries.push({ ts: e.timestamp, role: 'Human (answer to AI question)', text: m[1].replace(/\\n/g, '\n').replace(/\\"/g, '"') });
        }
      }
    }
  } else if (e.type === 'assistant' && Array.isArray(content)) {
    for (const part of content) {
      if (part.type === 'text' && part.text.trim()) entries.push({ ts: e.timestamp, role: 'AI', text: part.text.trim() });
      if (part.type === 'tool_use' && part.name === 'AskUserQuestion') {
        const qs = part.input.questions.map((q) => `- ${q.question}\n${q.options.map((o) => `  - ${o.label}: ${o.description}`).join('\n')}`).join('\n');
        entries.push({ ts: e.timestamp, role: 'AI (question to human)', text: qs });
      }
    }
  }
}

const lines = [
  `# ${title || 'AI session'}`,
  '',
  `Exported from the Claude Code transcript \`${require('path').basename(input)}\` with \`server/scripts/exportSessions.js\`.`,
  'Human prompts are verbatim (typos kept). Tool calls and their output (file reads, edits, test logs) are omitted; their results are in the slice records and git history. Secrets are redacted and two crude words are masked. Times are UTC (Pakistan time = UTC+5).',
  '',
];
for (const { ts, role, text } of entries) {
  lines.push(`### ${role} — ${ts ? ts.replace('T', ' ').slice(0, 19) : ''}`, '', redact(text), '');
}
fs.writeFileSync(output, lines.join('\n'));
console.log(`${entries.length} entries (${entries.filter((x) => x.role === 'Human').length} human prompts) -> ${output}`);
