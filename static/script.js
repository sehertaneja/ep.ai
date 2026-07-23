(function () {
  "use strict";

  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("pdf-input");
  const fileName = document.getElementById("file-name");
  const presetSelect = document.getElementById("preset-select");
  const promptBox = document.getElementById("prompt-box");
  const resetPromptBtn = document.getElementById("reset-prompt");
  const generateBtn = document.getElementById("generate-btn");
  const output = document.getElementById("output");
  const emptyState = document.getElementById("empty-state");
  const statusEl = document.getElementById("status");
  const copyBtn = document.getElementById("copy-btn");
  const downloadBtn = document.getElementById("download-btn");

  function showOutput(text) {
    output.textContent = text;
    output.hidden = false;
    if (emptyState) emptyState.hidden = true;
  }

  function showEmptyState() {
    output.hidden = true;
    output.textContent = "";
    if (emptyState) emptyState.hidden = false;
  }

  let presets = {};
  let selectedFile = null;
  // Tracks whether the user has manually edited the prompt away from the preset.
  let promptDirty = false;

  // ---- Load preset prompt texts --------------------------------------------
  fetch("/api/presets")
    .then((r) => r.json())
    .then((data) => {
      presets = data;
      applyPreset(presetSelect.value);
    })
    .catch(() => {
      setStatus("error", "Could not load prompt presets.");
    });

  function applyPreset(key) {
    const preset = presets[key];
    if (preset && !promptDirty) {
      promptBox.value = preset.prompt;
    } else if (preset && promptDirty) {
      // Keep the user's edits; do nothing.
    }
  }

  presetSelect.addEventListener("change", () => {
    // Switching preset resets the box to that preset (unless user edited it).
    if (!promptDirty) {
      applyPreset(presetSelect.value);
    } else {
      const ok = confirm(
        "You've edited the prompt. Replace it with the selected preset?"
      );
      if (ok) {
        promptDirty = false;
        const preset = presets[presetSelect.value];
        if (preset) promptBox.value = preset.prompt;
      }
    }
  });

  promptBox.addEventListener("input", () => {
    promptDirty = true;
  });

  resetPromptBtn.addEventListener("click", () => {
    const preset = presets[presetSelect.value];
    if (preset) {
      promptBox.value = preset.prompt;
      promptDirty = false;
    }
  });

  // ---- File handling -------------------------------------------------------
  function setFile(file) {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setStatus("error", "Please choose a PDF file.");
      return;
    }
    selectedFile = file;
    fileName.textContent = file.name;
    dropzone.classList.add("has-file");
    clearStatus();
  }

  fileInput.addEventListener("change", (e) => setFile(e.target.files[0]));

  ["dragenter", "dragover"].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    })
  );
  ["dragleave", "drop"].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
    })
  );
  dropzone.addEventListener("drop", (e) => {
    const file = e.dataTransfer.files[0];
    setFile(file);
  });

  // ---- Generate ------------------------------------------------------------
  generateBtn.addEventListener("click", async () => {
    if (!selectedFile) {
      setStatus("error", "Upload a PDF first.");
      return;
    }
    const formData = new FormData();
    formData.append("pdf", selectedFile);
    formData.append("preset", presetSelect.value);
    // Always send the current prompt-box contents as the free-text prompt so
    // that any edits the user made are honored.
    formData.append("prompt", promptBox.value || "");

    setLoading(true);
    setStatus("loading", "Generating report… this can take a few seconds.");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Generation failed.");
      }
      showOutput(data.output);
      setStatus("done", "Done.");
      copyBtn.disabled = false;
      downloadBtn.disabled = false;
    } catch (err) {
      showEmptyState();
      setStatus("error", err.message);
      copyBtn.disabled = true;
      downloadBtn.disabled = true;
    } finally {
      setLoading(false);
    }
  });

  // ---- Output tools --------------------------------------------------------
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(output.textContent);
      copyBtn.textContent = "Copied!";
      setTimeout(() => (copyBtn.textContent = "Copy"), 1500);
    } catch (_) {
      setStatus("error", "Copy failed — select the text manually.");
    }
  });

  downloadBtn.addEventListener("click", () => {
    const blob = new Blob([output.textContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zio-report.txt";
    a.click();
    URL.revokeObjectURL(url);
  });

  // ---- Helpers -------------------------------------------------------------
  function setLoading(isLoading) {
    generateBtn.disabled = isLoading;
    generateBtn.textContent = isLoading ? "Generating…" : "Generate report";
  }

  function setStatus(kind, msg) {
    statusEl.hidden = false;
    statusEl.className = "status " + kind;
    statusEl.innerHTML =
      kind === "loading" ? '<span class="spinner"></span>' + msg : msg;
  }

  function clearStatus() {
    statusEl.hidden = true;
    statusEl.textContent = "";
  }
})();
