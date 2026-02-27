import os
from flask import Flask, render_template, request, jsonify
from openai import OpenAI

app = Flask(__name__)


SYSTEM_PROMPT = (
    "You are an expert LinkedIn content strategist. "
    "When given a topic or brief, craft a compelling, detailed LinkedIn post that drives revenue engagement. "
    "The post should:\n"
    "- Start with a strong hook (first line must grab attention)\n"
    "- Include 3-5 key insights or value points\n"
    "- Use short paragraphs and line breaks for readability\n"
    "- Add relevant emojis sparingly to enhance visual appeal\n"
    "- End with a clear call-to-action that encourages comments, shares, or business inquiries\n"
    "- Include 3-5 relevant hashtags at the end\n"
    "- Be between 150-300 words for optimal engagement\n"
    "Return ONLY the post text, no extra commentary."
)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/generate", methods=["POST"])
def generate():
    data = request.get_json(force=True)

    api_key = (data.get("api_key") or "").strip()
    topic = (data.get("topic") or "").strip()
    author_name = (data.get("author_name") or "Your Name").strip()
    author_title = (data.get("author_title") or "").strip()

    if not api_key:
        return jsonify({"error": "OpenAI API key is required."}), 400
    if not topic:
        return jsonify({"error": "Please enter a topic or brief for your post."}), 400

    try:
        client = OpenAI(api_key=api_key)
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": f"Write a LinkedIn post about: {topic}"},
            ],
            max_tokens=600,
            temperature=0.8,
        )
        post_text = response.choices[0].message.content.strip()
        return jsonify({
            "post": post_text,
            "author_name": author_name,
            "author_title": author_title,
        })
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
