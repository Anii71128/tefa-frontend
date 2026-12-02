import { ref } from "vue";

const STORAGE_KEY = "tefa_testimonials";

function readTestimonials() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    const parsed = data ? JSON.parse(data) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Gagal membaca testimoni:", error);
    return [];
  }
}

export const testimonials = ref(readTestimonials());

export function getTestimonials() {
  testimonials.value = readTestimonials();

  return testimonials.value;
}

export function addTestimonial(data) {
  const newTestimonial = {
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
    name: data.name.trim(),
    rating: Number(data.rating),
    message: data.message.trim(),
    orderNumber: data.orderNumber || null,
    createdAt: new Date().toISOString(),
  };

  const updated = [newTestimonial, ...readTestimonials()];

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  testimonials.value = updated;

  return newTestimonial;
}

export function deleteTestimonial(id) {
  const updated = readTestimonials().filter((item) => item.id !== id);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  testimonials.value = updated;
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      testimonials.value = readTestimonials();
    }
  });
}
