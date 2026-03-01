const form = document.getElementById("preview-form");
const statusEl = document.getElementById("status");
const previewEl = document.getElementById("preview");
const submitBtn = document.getElementById("submit-btn");
const imageWrapEl = document.getElementById("image-wrap");
const previewImageEl = document.getElementById("preview-image");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = {
    topic: document.getElementById("topic").value.trim(),
    audience: document.getElementById("audience").value.trim(),
    goal: document.getElementById("goal").value.trim(),
    tone: document.getElementById("tone").value.trim(),
    cta: document.getElementById("cta").value.trim(),
  };

  if (!payload.topic) {
    statusEl.textContent = "Please enter a topic before generating.";
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Generating...";
  statusEl.textContent = "Creating your LinkedIn post preview and image...";
  previewEl.textContent = "";
  previewImageEl.removeAttribute("src");
  imageWrapEl.classList.add("hidden");

  try {
    const response = await fetch("/api/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Request failed.");
    }

    statusEl.textContent = result.imageError
      ? "Preview generated. Image could not be generated this time."
      : "Preview and image generated successfully.";
    previewEl.textContent = result.preview;

    if (result.imageUrl) {
      previewImageEl.src = result.imageUrl;
      imageWrapEl.classList.remove("hidden");
    }
  } catch (error) {
    statusEl.textContent = `Error: ${error.message}`;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Generate Preview";
  }
});
