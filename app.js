
// ======================================
// GOVA AI - MAIN APPLICATION
// ======================================

// 1. BACKEND CONNECTION
const API_URL = "https://gova-ai-backened.vikramadityasingh189.workers.dev/";

// Example:
// https://gova-ai-backend.yourname.workers.dev

// 2. ELEMENTS
const messages = document.getElementById("messages");
const input = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const welcome = document.getElementById("welcome");
const historyList = document.getElementById("historyList");
const pdfInput = document.getElementById("pdfInput");
const fileStatus = document.getElementById("fileStatus");

// 3. APPLICATION DATA
let chats = JSON.parse(
  localStorage.getItem("govaChats") || "[]"
);

let currentChatId = null;
let studyMaterial = "";
let studyMode = false;
let busy = false;

// 4. SAVE DATA
function saveChats() {
  localStorage.setItem(
    "govaChats",
    JSON.stringify(chats)
  );
}

// 5. CREATE NEW CHAT
function newChat() {
  currentChatId = Date.now();

  const chat = {
    id: currentChatId,
    title: "New Conversation",
    messages: []
  };

  chats.unshift(chat);

  saveChats();
  renderChat();
  renderHistory();
}

// 6. GET CURRENT CHAT
function getCurrentChat() {
  return chats.find(
    chat => chat.id === currentChatId
  );
}

// 7. DISPLAY MESSAGES
function renderChat() {
  messages.innerHTML = "";

  const chat = getCurrentChat();

  welcome.style.display =
    chat && chat.messages.length ? "none" : "block";

  if (!chat) return;

  chat.messages.forEach(message => {
    addMessageToScreen(
      message.role,
      message.text,
      false
    );
  });

  scrollBottom();
}

// 8. ADD MESSAGE
function addMessageToScreen(role, text, save = true) {
  const wrapper = document.createElement("div");
  wrapper.className = "message " + role;

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  // textContent prevents HTML injection.
  bubble.textContent = text;

  wrapper.appendChild(bubble);
  messages.appendChild(wrapper);

  if (save) {
    const chat = getCurrentChat();

    if (chat) {
      chat.messages.push({ role, text });

      if (role === "user" &&
          chat.title === "New Conversation") {
        chat.title = text.slice(0, 35);
      }

      saveChats();
      renderHistory();
    }
  }

  scrollBottom();
  return wrapper;
}

// 9. SCROLL TO BOTTOM
function scrollBottom() {
  const area = document.getElementById("chatArea");

  area.scrollTop = area.scrollHeight;
}

// 10. DISPLAY CHAT HISTORY
function renderHistory() {
  historyList.innerHTML = "";

  chats.forEach(chat => {
    const button = document.createElement("button");

    button.className = "history-item";
    button.textContent = "💬 " + chat.title;

    button.onclick = () => {
      currentChatId = chat.id;
      renderChat();
      renderHistory();
    };

    if (chat.id === currentChatId) {
      button.style.background = "#303047";
    }

    historyList.appendChild(button);
  });
}

// 11. SHOW LOADING
function showLoading() {
  const wrapper = document.createElement("div");
  wrapper.className = "message assistant";
  wrapper.id = "loading";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = "GOVA AI is thinking...";

  wrapper.appendChild(bubble);
  messages.appendChild(wrapper);

  scrollBottom();
}

// 12. SEND MESSAGE TO AI
async function sendMessage(customMessage = null) {
  if (busy) return;

  const message = (
    customMessage || input.value
  ).trim();

  if (!message) return;

  if (!API_URL.startsWith("https://")) {
    alert("Please configure your Cloudflare Worker URL.");
    return;
  }

  if (!currentChatId) {
    newChat();
  }

  busy = true;
  sendBtn.disabled = true;

  input.value = "";

  const chat = getCurrentChat();

  addMessageToScreen("user", message, true);

  showLoading();

  const history = chat.messages
    .slice(0, -1)
    .slice(-12);

  try {
    const response = await fetch(API_URL, {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        message,
        history,
        material: studyMaterial,
        mode: studyMode ? "study" : "normal"
      })
    });

    const data = await response.json();

    document.getElementById("loading")?.remove();

    if (!response.ok) {
      throw new Error(data.error || "API request failed.");
    }

    if (!data.answer) {
      throw new Error("No answer was received.");
    }

    addMessageToScreen(
      "assistant",
      data.answer,
      true
    );

  } catch (error) {
    document.getElementById("loading")?.remove();

    addMessageToScreen(
      "assistant",
      "Sorry! Something went wrong.\n\n" +
      error.message +
      "\n\nCheck your API connection and try again.",
      true
    );

  } finally {
    busy = false;
    sendBtn.disabled = false;
    input.focus();
  }
}

// 13. SEND BUTTON
sendBtn.addEventListener("click", () => {
  sendMessage();
});

// 14. ENTER TO SEND
input.addEventListener("keydown", event => {
  if (
    event.key === "Enter" &&
    !event.shiftKey
  ) {
    event.preventDefault();
    sendMessage();
  }
});

// 15. NEW CHAT BUTTON
document.getElementById("newChat")
  .addEventListener("click", newChat);

// 16. CLEAR CURRENT CHAT
document.getElementById("clearChat")
  .addEventListener("click", () => {
    if (!confirm("Clear this conversation?")) return;

    const chat = getCurrentChat();

    if (chat) {
      chat.messages = [];
      chat.title = "New Conversation";
    }

    renderChat();
    saveChats();
    renderHistory();
  });

// 17. SUGGESTED PROMPTS
document.querySelectorAll("[data-prompt]")
  .forEach(button => {
    button.addEventListener("click", () => {
      sendMessage(button.dataset.prompt);
    });
  });

// 18. STUDY MODE
document.getElementById("studyBtn")
  .addEventListener("click", () => {
    studyMode = !studyMode;

    document.getElementById("studyBtn")
      .textContent = studyMode
      ? "🎓 Study Mode ON"
      : "🎓 Study Mode";

    addMessageToScreen(
      "assistant",
      studyMode
        ? "Study Mode is now active. I will focus on simple explanations, examples and learning."
        : "Study Mode has been switched off.",
      true
    );
  });

// 19. PDF UPLOAD
pdfInput.addEventListener("change", async event => {
  const file = event.target.files[0];

  if (!file) return;

  if (file.type !== "application/pdf") {
    alert("Please select a PDF file.");
    return;
  }

  if (file.size > 8 * 1024 * 1024) {
    alert("Please choose a PDF smaller than 8 MB.");
    return;
  }

  if (!window.pdfjsLib) {
    alert("PDF reader could not load. Check your internet.");
    return;
  }

  fileStatus.textContent = "Reading PDF...";

  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

    const buffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
      data: new Uint8Array(buffer)
    }).promise;

    let extracted = "";

    const pagesToRead = Math.min(pdf.numPages, 30);

    for (let i = 1; i <= pagesToRead; i++) {
      const page = await pdf.getPage(i);

      const content = await page.getTextContent();

      const text = content.items
        .map(item => item.str)
        .join(" ");

      extracted += "\n\nPAGE " + i + "\n" + text;

      if (extracted.length >= 20000) {
        break;
      }
    }

    if (!extracted.trim()) {
      throw new Error(
        "No readable text found. This may be a scanned PDF."
      );
    }

    studyMaterial = extracted.slice(0, 20000);

    fileStatus.textContent =
      "✓ " + file.name + " uploaded";

    addMessageToScreen(
      "assistant",
      "Your PDF has been processed!\n\n" +
      "Document: " + file.name +
      "\nPages processed: " + pagesToRead +
      "\n\nYou can now ask me questions about your document.",
      true
    );

  } catch (error) {
    fileStatus.textContent = "PDF error";

    alert(error.message);

  } finally {
    pdfInput.value = "";
  }
});

// 20. QUIZ GENERATOR
document.getElementById("quizBtn")
  .addEventListener("click", () => {

    const topic = studyMaterial
      ? "the uploaded study material"
      : "important school subjects";

    const prompt =
      "Create a quiz based on " + topic +
      ". Give me 10 multiple-choice questions, " +
      "four options per question, and an answer key " +
      "at the end. Use clear school-level language.";

    sendMessage(prompt);
  });

// 21. VOICE INPUT
const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

const voiceBtn = document.getElementById("voiceBtn");

if (SpeechRecognition) {
  const recognition = new SpeechRecognition();

  recognition.lang = "en-IN";
  recognition.interimResults = false;

  voiceBtn.addEventListener("click", () => {
    recognition.start();
    voiceBtn.textContent = "🔴";
  });

  recognition.onresult = event => {
    input.value =
      event.results[0][0].transcript;

    voiceBtn.textContent = "🎤";
  };

  recognition.onerror = () => {
    voiceBtn.textContent = "🎤";
    alert("Voice input could not start.");
  };

  recognition.onend = () => {
    voiceBtn.textContent = "🎤";
  };

} else {
  voiceBtn.addEventListener("click", () => {
    alert("Voice input is not supported in this browser.");
  });
}

// 22. READ ANSWER ALOUD
messages.addEventListener("dblclick", event => {
  const bubble = event.target.closest(".bubble");

  if (!bubble) return;

  if (!window.speechSynthesis) {
    alert("Speech output is unavailable.");
    return;
  }

  speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(
    bubble.textContent
  );

  speech.lang = "en-IN";
  speech.rate = 1;

  speechSynthesis.speak(speech);
});

// 23. MOBILE SIDEBAR
document.getElementById("menuBtn")
  .addEventListener("click", () => {
    document.getElementById("sidebar")
      .classList.toggle("open");
  });

// 24. INITIALIZE APP
if (chats.length) {
  currentChatId = chats[0].id;
  renderChat();
} else {
  newChat();
}

renderHistory();
