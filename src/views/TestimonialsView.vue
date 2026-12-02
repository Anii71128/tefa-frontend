<script setup>
import { computed, onMounted } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { Star, MessageSquareQuote, PenLine } from "lucide-vue-next";
import MainLayout from "../components/layouts/MainLayout.vue";
import { testimonials, getTestimonials } from "../services/testimonials";

const route = useRoute();

const items = computed(() => testimonials.value);

const averageRating = computed(() => {
  if (!items.value.length) return "0.0";

  const total = items.value.reduce(
    (sum, item) => sum + Number(item.rating || 0),
    0,
  );

  return (total / items.value.length).toFixed(1);
});

function formatDate(value) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
  }).format(new Date(value));
}

function initials(name) {
  return String(name || "Pelanggan")
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

onMounted(getTestimonials);
</script>

<template>
  <MainLayout>
    <section class="space-y-7">
      <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p
            class="text-[11px] font-bold uppercase tracking-wide text-primary-600"
          >
            Kepercayaan Pelanggan
          </p>
          <h1
            class="mt-2 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl"
          >
            Semua Testimoni
          </h1>
          <p class="mt-2 max-w-xl text-sm leading-relaxed text-neutral-500">
            Pengalaman dan pendapat pelanggan tentang produk serta layanan TEFA.
          </p>
        </div>

        <RouterLink
          to="/testimonial-form"
          class="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary-700 px-5 text-sm font-semibold text-white transition hover:bg-primary-800"
        >
          <PenLine class="size-4" />
          Tulis Testimoni
        </RouterLink>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="rounded-2xl border border-neutral-200 bg-white p-5">
          <p class="text-sm text-neutral-500">Total Testimoni</p>
          <p class="mt-2 text-3xl font-extrabold text-neutral-900">
            {{ items.length }}
          </p>
          <p class="mt-1 text-xs text-neutral-400">
            Testimoni tersimpan di browser ini
          </p>
        </div>

        <div class="rounded-2xl border border-neutral-200 bg-white p-5">
          <p class="text-sm text-neutral-500">Rata-rata Rating</p>
          <div class="mt-2 flex items-center gap-2">
            <p class="text-3xl font-extrabold text-neutral-900">
              {{ averageRating }}
            </p>
            <div class="flex text-amber-400">
              <Star class="size-5 fill-current" />
            </div>
          </div>
          <p class="mt-1 text-xs text-neutral-400">
            Dari seluruh ulasan yang tersimpan
          </p>
        </div>
      </div>

      <div
        v-if="route.query.submitted === 'success'"
        class="rounded-2xl border border-primary-200 bg-primary-50 px-5 py-4 text-sm font-medium text-primary-800"
      >
        Terima kasih! Testimoni kamu berhasil disimpan.
      </div>

      <div v-if="items.length" class="grid gap-4 md:grid-cols-2">
        <article
          v-for="item in items"
          :key="item.id"
          class="flex flex-col rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm"
        >
          <div class="flex items-center gap-1 text-amber-400">
            <Star
              v-for="star in 5"
              :key="star"
              class="size-4"
              :class="star <= item.rating ? 'fill-current' : 'text-neutral-200'"
            />
            <span class="ml-2 text-xs font-semibold text-neutral-500">
              {{ item.rating }}/5
            </span>
          </div>

          <blockquote
            class="mt-5 flex-1 text-sm leading-relaxed text-neutral-600"
          >
            "{{ item.message }}"
          </blockquote>

          <div
            class="mt-5 flex items-center gap-3 border-t border-neutral-100 pt-4"
          >
            <div
              class="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700"
            >
              {{ initials(item.name) }}
            </div>

            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-bold text-neutral-900">
                {{ item.name }}
              </p>
              <p class="mt-0.5 text-xs text-neutral-500">
                {{ formatDate(item.createdAt) }}
              </p>
            </div>
          </div>

          <p v-if="item.orderNumber" class="mt-3 text-[11px] text-neutral-400">
            Pesanan: {{ item.orderNumber }}
          </p>
        </article>
      </div>

      <div
        v-else
        class="rounded-3xl border border-neutral-200 bg-white px-6 py-14 text-center"
      >
        <div
          class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-700"
        >
          <MessageSquareQuote class="size-7" />
        </div>
        <h2 class="mt-5 text-lg font-extrabold text-neutral-900">
          Belum Ada Testimoni
        </h2>
        <p
          class="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-neutral-500"
        >
          Jadilah pelanggan pertama yang membagikan pengalaman menggunakan
          produk TEFA.
        </p>
        <RouterLink
          to="/testimonial-form"
          class="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-primary-700 px-6 text-sm font-semibold text-white hover:bg-primary-800"
        >
          Tulis Testimoni
        </RouterLink>
      </div>
    </section>
  </MainLayout>
</template>
