const fs = require('fs');
const path = require('path');

const KNOWLEDGE_DIR = path.join(__dirname, '..', 'knowledge');
const PRIMARY_OUTPUT_FILE = path.join(__dirname, '..', 'assets', 'data', 'tongan-knowledge.json');

const filesToInclude = [
  'profile.md',
  'projects.md',
  'education_experience.md',
  'hobbies.md'
];

function compileKnowledge() {
  console.log('Compiling Tongan AI knowledge base...');

  const sections = [];
  let totalChars = 0;

  for (const filename of filesToInclude) {
    const filePath = path.join(KNOWLEDGE_DIR, filename);
    if (!fs.existsSync(filePath)) {
      console.error(`[Error] Missing required file: ${filePath}`);
      process.exit(1);
    }
    const content = fs.readFileSync(filePath, 'utf-8').trim();
    totalChars += content.length;
    sections.push({
      file: filename,
      title: filename.replace('.md', ''),
      content
    });
  }

  const combinedContent = sections.map((s) => s.content).join('\n\n---\n\n');
  const payload = {
    name: 'Tongan AI',
    persona: 'Tongan AI (First-person)',
    updatedAt: new Date().toISOString(),
    characterCount: totalChars,
    estimatedTokens: Math.ceil(totalChars / 4),
    sections,
    combinedContext: combinedContent
  };

  if (fs.existsSync(PRIMARY_OUTPUT_FILE)) {
    try {
      const existing = JSON.parse(fs.readFileSync(PRIMARY_OUTPUT_FILE, 'utf-8'));
      const unchanged =
        existing.name === payload.name &&
        existing.persona === payload.persona &&
        existing.characterCount === payload.characterCount &&
        existing.combinedContext === payload.combinedContext &&
        JSON.stringify(existing.sections) === JSON.stringify(payload.sections);
      if (unchanged) {
        console.log('Knowledge unchanged; skipping write.');
        return;
      }
    } catch (e) {}
  }

  const outDir = path.dirname(PRIMARY_OUTPUT_FILE);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const jsonStr = JSON.stringify(payload, null, 2);
  fs.writeFileSync(PRIMARY_OUTPUT_FILE, jsonStr, 'utf-8');

  console.log('Knowledge successfully compiled to:');
  console.log(`  - ${PRIMARY_OUTPUT_FILE}`);
  console.log(`Total sections: ${sections.length}`);
  console.log(`Total characters: ${totalChars.toLocaleString()} (~${payload.estimatedTokens.toLocaleString()} tokens)`);
}

compileKnowledge();