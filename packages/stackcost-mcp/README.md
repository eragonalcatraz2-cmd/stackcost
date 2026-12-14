# StackCost MCP Server (`stackcost-mcp`)

A zero-dependency Model Context Protocol (MCP) server that gives AI coding and FinOps agents (**Claude Code**, **Cursor**, **Windsurf**, **Claude Desktop**) live 2026 pricing math powered by [StackCost](https://stackcost-dev.pages.dev).

## Available Tools

- `estimate_llm_api_cost` — Compare OpenAI GPT-6, Claude 5.5, Gemini 4 & DeepSeek V4.1 with caching, Batch, off-peak & >272K context multipliers
- `compare_automation_tco` — Compare Zapier tasks vs Make credits vs n8n Cloud vs self-hosted VPS
- `compare_mor_payment_fees` — Compare Creem, Polar.sh, Paddle & Stripe Managed Payments (Lemon Squeezy Mar 2027 sunset)
- `gpu_vs_api_breakeven` — Calculate exact monthly token breakeven between 24/7 H100/A100 GPUs and LLM APIs

## Quick Setup (Node 18+ Required, Zero `npm install`)

Add to your Claude Desktop / Cursor / Claude Code MCP config:

```json
{
  "mcpServers": {
    "stackcost": {
      "command": "node",
      "args": ["/path/to/stackcost/packages/stackcost-mcp/index.mjs"]
    }
  }
}
```
