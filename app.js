const STORAGE_KEY = "yunjishiben.notes.v1";

const noteList = document.getElementById("noteList");
const noteCount = document.getElementById("noteCount");
const searchInput = document.getElementById("searchInput");
const newNoteBtn = document.getElementById("newNoteBtn");
const clearAllBtn = document.getElementById("clearAllBtn");
const deleteNoteBtn = document.getElementById("deleteNoteBtn");
const togglePinBtn = document.getElementById("togglePinBtn");
const titleInput = document.getElementById("titleInput");
const contentInput = document.getElementById("contentInput");
const editorTitle = document.getElementById("editorTitle");
const statusText = document.getElementById("statusText");
const lastSavedText = document.getElementById("lastSavedText");
const noteItemTemplate = document.getElementById("noteItemTemplate");

let notes = loadNotes();
let activeNoteId = notes[0]?.id ?? null;
let searchQuery = "";
let saveTimer = null;

function createId() {
  return `note_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function escapeText(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[character];
  });
}

function loadNotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [createNote()];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createNote()];
    }

    return parsed.map((note) => ({
      id: note.id || createId(),
      title: typeof note.title === "string" ? note.title : "未命名记事",
      content: typeof note.content === "string" ? note.content : "",
      createdAt: note.createdAt || new Date().toISOString(),
      updatedAt: note.updatedAt || note.createdAt || new Date().toISOString(),
      pinned: Boolean(note.pinned),
    }));
  } catch {
    return [createNote()];
  }
}

function createNote() {
  const now = new Date().toISOString();
  return {
    id: createId(),
    title: "新记事",
    content: "",
    createdAt: now,
    updatedAt: now,
    pinned: false,
  };
}

function saveNotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function formatTime(value) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatPreview(note) {
  const text = `${note.title}\n${note.content}`.trim();
  return text ? text.slice(0, 80) : "空白记事";
}

function getActiveNote() {
  return notes.find((note) => note.id === activeNoteId) || null;
}

function setStatus(message) {
  statusText.textContent = message;
}

function updateSavedLabel() {
  const activeNote = getActiveNote();
  if (!activeNote) {
    lastSavedText.textContent = "";
    return;
  }

  lastSavedText.textContent = `最近保存：${formatTime(activeNote.updatedAt)}`;
}

function syncEditor() {
  const activeNote = getActiveNote();
  const hasNote = Boolean(activeNote);

  titleInput.disabled = !hasNote;
  contentInput.disabled = !hasNote;
  deleteNoteBtn.disabled = !hasNote;
  togglePinBtn.disabled = !hasNote;

  if (!hasNote) {
    editorTitle.textContent = "未选择";
    titleInput.value = "";
    contentInput.value = "";
    setStatus("先新建一条记事开始使用。");
    lastSavedText.textContent = "";
    return;
  }

  editorTitle.textContent = activeNote.title.trim() || "未命名记事";
  titleInput.value = activeNote.title;
  contentInput.value = activeNote.content;
  setStatus("内容会在本地自动保存。");
  togglePinBtn.textContent = activeNote.pinned ? "取消置顶" : "置顶";
  updateSavedLabel();
}

function renderNotes() {
  noteList.innerHTML = "";

  const filteredNotes = notes.filter((note) => {
    const keyword = searchQuery.trim().toLowerCase();
    if (!keyword) {
      return true;
    }

    return `${note.title}\n${note.content}`.toLowerCase().includes(keyword);
  });

  const orderedNotes = filteredNotes.sort((left, right) => {
    if (left.pinned !== right.pinned) {
      return Number(right.pinned) - Number(left.pinned);
    }

    return new Date(right.updatedAt) - new Date(left.updatedAt);
  });

  noteCount.textContent = `${notes.length} 条记事`;

  if (orderedNotes.length === 0) {
    const emptyState = document.createElement("div");
    emptyState.className = "note-item";
    emptyState.innerHTML = "<strong>没有找到匹配的记事</strong><p class='note-item-preview'>试试换个关键词，或者清空搜索重新查看全部内容。</p>";
    noteList.appendChild(emptyState);
    return;
  }

  for (const note of orderedNotes) {
    const fragment = noteItemTemplate.content.cloneNode(true);
    const button = fragment.querySelector(".note-item");
    const title = fragment.querySelector(".note-item-title");
    const preview = fragment.querySelector(".note-item-preview");
    const time = fragment.querySelector(".note-item-time");
    const count = fragment.querySelector(".note-item-count");

    button.classList.toggle("active", note.id === activeNoteId);
    button.classList.toggle("pinned", note.pinned);
    title.textContent = note.title.trim() || "未命名记事";
    preview.textContent = formatPreview(note);
    time.textContent = formatTime(note.updatedAt);
    count.textContent = `${note.content.trim().length} 字`;
    button.addEventListener("click", () => {
      activeNoteId = note.id;
      syncEditor();
      renderNotes();
    });

    noteList.appendChild(fragment);
  }
}

function persistAndRerender(message) {
  saveNotes();
  renderNotes();
  syncEditor();
  if (message) {
    setStatus(message);
  }
}

function updateActiveNote(updates) {
  const activeNote = getActiveNote();
  if (!activeNote) {
    return;
  }

  Object.assign(activeNote, updates, {
    updatedAt: new Date().toISOString(),
  });

  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveNotes();
    updateSavedLabel();
  }, 180);
}

function addNote() {
  const note = createNote();
  notes = [note, ...notes];
  activeNoteId = note.id;
  persistAndRerender("已创建新记事。");
}

function deleteActiveNote() {
  const activeNote = getActiveNote();
  if (!activeNote) {
    return;
  }

  const confirmed = window.confirm(`确定删除“${activeNote.title || "未命名记事"}”吗？`);
  if (!confirmed) {
    return;
  }

  notes = notes.filter((note) => note.id !== activeNote.id);
  if (notes.length === 0) {
    const fallback = createNote();
    notes = [fallback];
    activeNoteId = fallback.id;
  } else if (activeNoteId === activeNote.id) {
    activeNoteId = notes[0].id;
  }

  persistAndRerender("记事已删除。");
}

function togglePin() {
  const activeNote = getActiveNote();
  if (!activeNote) {
    return;
  }

  const nextPinned = !activeNote.pinned;
  updateActiveNote({ pinned: nextPinned });
  persistAndRerender(nextPinned ? "已置顶。" : "已取消置顶。");
}

newNoteBtn.addEventListener("click", addNote);
deleteNoteBtn.addEventListener("click", deleteActiveNote);
togglePinBtn.addEventListener("click", togglePin);
clearAllBtn.addEventListener("click", () => {
  const confirmed = window.confirm("确定清空所有记事吗？该操作无法撤销。");
  if (!confirmed) {
    return;
  }

  notes = [createNote()];
  activeNoteId = notes[0].id;
  persistAndRerender("所有记事已清空。");
});

searchInput.addEventListener("input", (event) => {
  searchQuery = event.target.value;
  renderNotes();
});

titleInput.addEventListener("input", (event) => {
  updateActiveNote({ title: event.target.value });
  editorTitle.textContent = event.target.value.trim() || "未命名记事";
  renderNotes();
});

contentInput.addEventListener("input", (event) => {
  updateActiveNote({ content: event.target.value });
  renderNotes();
});

window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY) {
    return;
  }

  notes = loadNotes();
  if (!notes.some((note) => note.id === activeNoteId)) {
    activeNoteId = notes[0]?.id ?? null;
  }
  renderNotes();
  syncEditor();
});

saveNotes();
renderNotes();
syncEditor();
