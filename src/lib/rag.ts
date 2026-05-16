import { search } from "./vectorstore";
import { SearchResult } from "@/types";

function buildSystemPrompt(sources: SearchResult[]): string {
  const contextParts = sources.map(
    (s, i) =>
      `[来源${i + 1}] (文档: ${s.documentName})\n${s.content}`
  );

  const context = contextParts.join("\n\n---\n\n");

  return `你是一个知识库助手。请严格基于以下提供的上下文信息回答用户的问题。

## 规则
- 只使用上下文中提供的信息来回答
- 如果上下文不包含相关信息，请明确告知用户
- 回答时引用具体的来源编号，如 [来源1] 或 [来源2]
- 用中文回答

## 上下文

${context}`;
}

export async function ragQuery(question: string, topK: number = 5) {
  const sources = search(question, topK);
  const systemPrompt = buildSystemPrompt(sources);

  const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: question },
      ],
      temperature: 0.3,
      stream: true,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`DeepSeek API error: ${response.status} ${err}`);
  }

  return { response, sources };
}
