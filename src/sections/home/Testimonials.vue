<script setup>
import { computed, onMounted } from "vue";
import { RouterLink } from "vue-router";
import { Star, MessageSquareQuote, ArrowRight } from "lucide-vue-next";
import { testimonials, getTestimonials } from "../../services/testimonials";

const items = computed(() => testimonials.value.slice(0, 4));

function initials(name) {
  return String(name || "Pelanggan")
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(value) {
  if (!value) return "";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(new Date(value));
}

onMounted(getTestimonials);
</script>

<template>
  <section class="@container">
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p
          class="text-[11px] font-bold uppercase tracking-wide text-primary-600"
        >
          Kepercayaan Pelanggan
        </p>
        <h2
          class="mt-2 text-2xl font-extrabold tracking-tight text-neutral-900 @2xl:text-3xl"
        >
          Apa Kata Pengguna Produk TEFA?
        </h2>
        <p class="mt-3 max-w-xl text-sm text-neutral-500">
          Pengalaman nyata pelanggan yang telah menggunakan produk dan layanan
          TEFA.
        </p>
      </div>

      <RouterLink
        to="/testimonials"
        class="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-primary-700 transition hover:text-primary-900"
      >
        Lihat semua testimoni
        <ArrowRight class="size-4" />
      </RouterLink>
    </div>

    <div
      v-if="items.length"
      class="mt-8 grid grid-cols-1 gap-5 @xl:grid-cols-2 @4xl:grid-cols-3 @6xl:grid-cols-4"
    >
      <article
        v-for="item in items"
        :key="item.id"
        class="flex flex-col rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm"
      >
        <div class="flex items-center gap-0.5 text-amber-400">
          <Star
            v-for="star in 5"
            :key="star"
            class="size-4"
            :class="star <= item.rating ? 'fill-current' : 'text-neutral-200'"
          />
        </div>

        <blockquote
          class="mt-4 flex-1 text-[13px] leading-relaxed text-neutral-600"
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

          <div class="min-w-0">
            <p class="truncate text-sm font-bold text-neutral-900">
              {{ item.name }}
            </p>
            <p class="mt-0.5 text-[11px] text-neutral-500">
              {{ formatDate(item.createdAt) }}
            </p>
          </div>
        </div>
      </article>
    </div>

    <div
      v-else
      class="mt-8 rounded-3xl border border-dashed border-neutral-300 bg-white px-6 py-10 text-center"
    >
      <div
        class="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-700"
      >
        <MessageSquareQuote class="size-6" />
      </div>

      <h3 class="mt-4 text-base font-bold text-neutral-900">
        Jadilah yang Pertama Berbagi!
      </h3>
      <p class="mt-2 text-sm text-neutral-500">
        Belum ada testimoni. Bagikan pengalaman Anda menggunakan produk TEFA.
      </p>

      <RouterLink
        to="/testimonial-form"
        class="mt-5 inline-flex items-center justify-center rounded-xl bg-primary-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-800"
      >
        Tulis Testimoni
      </RouterLink>
    </div>
  </section>
</template>
