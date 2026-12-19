import gradio as gr
import spaces
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL_ID = "Qwen/Qwen3-4B-Instruct-2507"
tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
model = AutoModelForCausalLM.from_pretrained(MODEL_ID, torch_dtype=torch.bfloat16).to("cuda").eval()

@spaces.GPU(duration=120)
def infer(system, user, max_tokens):
    system = str(system or "")
    user = str(user or "")
    if not user.strip() or len(system) + len(user) > 30000:
        raise gr.Error("Provide a prompt under 30,000 characters.")
    messages = [{"role": "system", "content": system}, {"role": "user", "content": user}]
    prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    inputs = tokenizer(prompt, return_tensors="pt").to("cuda")
    if inputs.input_ids.shape[-1] > 4096:
        raise gr.Error("Prompt exceeds 4096 tokens; shorten it.")
    count = max(1, min(int(max_tokens or 160), 512))
    with torch.inference_mode():
        output = model.generate(**inputs, max_new_tokens=count, do_sample=False, pad_token_id=tokenizer.eos_token_id)
    return tokenizer.decode(output[0][inputs.input_ids.shape[-1]:], skip_special_tokens=True).strip()
with gr.Blocks() as demo:
    gr.Markdown("FELLM V3 inference bridge. Do not submit sensitive data.")
    system = gr.Textbox(label="System instruction")
    user = gr.Textbox(label="Prompt", lines=6)
    tokens = gr.Number(value=160, precision=0, label="Maximum new tokens (1-512)")
    result = gr.Textbox(label="Response", lines=8)
    gr.Button("Generate").click(infer, inputs=[system, user, tokens], outputs=result, api_name="infer")
demo.queue(default_concurrency_limit=1).launch()