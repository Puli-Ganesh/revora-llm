
require("dotenv").config();
const OpenAI = require("openai");
const readline = require("readline");

const client = new OpenAI({
  baseURL: process.env.BASE_URL || "http://localhost:3001/v1",
  apiKey: process.env.API_KEY,
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function main() {
  console.log("\n=== AI CODING AGENT ===");
  console.log("Exit cheyyadaniki: exit\n");

  while (true) {
    const task = await new Promise((resolve) =>
      rl.question("Nee project instruction: ", resolve)
    );

    if (task.trim().toLowerCase() === "exit") break;
    if (!task.trim()) continue;

    try {
      console.log("\nAI is thinking...\n");

      const response = await client.chat.completions.create({
        model: process.env.MODEL || "auto",
        messages: [
          {
            role: "system",
            content:
              "You are an expert coding assistant. Help build complete software projects. Provide complete code for every requested file, with each filename clearly labeled. Explain how to run the project. Do not claim you saved files automatically.",
          },
          { role: "user", content: task },
        ],
        max_tokens: 4000,
      });

      console.log(response.choices[0].message.content);
      console.log("\n");
    } catch (error) {
      console.log("API Error:", error.message);
    }
  }

  rl.close();
}

main();