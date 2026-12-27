import type { VoiceProfile } from "./voice-profile";

// Match literal knowledge lines in the browser. Never infer a price or a booking.
const skip = new Set("a an and are as at be can could do does for from have i in is it me my of on or please tell the there to what when where which who will with you your how about available availability any much offer ask get need want would like cost price charges charge fee".split(" "));
const aliases: Record<string,string> = {
  sundays:"sunday", saturdays:"saturday", location:"address", located:"address",
  timings:"hours", timing:"hours", open:"hours", closed:"hours", opening:"hours",
  services:"service", treatments:"service", treatment:"service", consultation:"consult",
  appointments:"appointment", reschedule:"rescheduled", payments:"payment",
  "रविवार":"sunday", "समय":"hours", "पता":"address", "फीस":"fee", "सेवाएं":"service",
};

function keywords(value:string) {
  const words=value.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return [...new Set(words.map(w=>Object.hasOwn(aliases,w)?aliases[w]:w)
    .filter(w=>!skip.has(w) && w.length>1))];
}

function knowledgeLines(facts:string) {
  const blocks=facts.replace(/\r/g,"").replace(/\n[ \t]*(?:answer|a)[.:]\s*/gi," ")
    .split(/\n\s*\n/);
  return blocks.flatMap(block=>{
    const lines=block.split("\n").map(line=>line.trim()).filter(Boolean);
    const title=lines[0];
    if(lines.length>1 && /^[A-Z &]+$/.test(title)){
      return [lines.join("\n"), ...lines.slice(1)];
    }
    return lines.flatMap(line=>line.includes("?")?[line]:line.split(/(?<!Dr\.)(?<=\.)\s+(?=[A-Z])/));
  });
}

export function simulate(profile:VoiceProfile, question:string) {
  const hindi=profile.language==="hi-IN";
  const text=question.toLowerCase().trim();
  if (/^(hi|hello|hey|नमस्ते)[!. ]*$/i.test(text)) {
    return hindi ? `नमस्ते! मैं ${profile.name} हूँ। मैं आपकी क्या मदद कर सकता हूँ?`
      : `Hi, I'm ${profile.name} from ${profile.business}. How can I help?`;
  }
  if (/your name|who are you|आपका नाम/.test(text)) {
    return hindi ? `मैं ${profile.name} हूँ, ${profile.business} का एआई सहायक।`
      : `I'm ${profile.name}, the AI receptionist for ${profile.business}.`;
  }
  const terms=keywords(question);
  const lines=knowledgeLines(profile.facts);
  const matches=lines.map(line=>{
    const words=keywords(line.split("\n")[0]);
    const hits=terms.filter(term=>words.includes(term)).length;
    const score=hits ? hits*10+hits/words.length : 0;
    return {line, score};
  }).filter(item=>item.score>0).sort((a,b)=>b.score-a.score);
  const best=matches[0];
  if (best) {
    return matches.filter(m=>m.score===best.score).slice(0,2)
      .map(m=>m.line.replace(/^[^?\n]+\?\s+(?=\S)/,"")).join("\n");
  }
  return hindi ? "इसकी जानकारी उपलब्ध नहीं है। टीम से पुष्टि करनी होगी।"
    : "I don't have that information in my business details. The team would need to confirm.";
}
