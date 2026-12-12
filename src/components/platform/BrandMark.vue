<template>
  <span class="brand-mark" aria-hidden="true">
    <svg viewBox="0 0 32 32" fill="currentColor">
      <path d="M3 12 15 5l4 2-3 5 7 2 2 3-10 5-12-7z" opacity=".35" />
      <path d="m3 19 12 6 12-6v4l-12 6-12-6zM3 12l12 6 6-3 4 2-10 5-12-6z" />
      <path d="M23 2c1.6 5 2.4 6 7 7.5-4.6 1.4-5.4 2.4-7 7.5-1.4-5.1-2.4-6.1-7-7.5C20.6 8 21.6 7 23 2Z" />
    </svg>
  </span>
</template>
<style scoped>
.brand-mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  color: var(--text-inverse);
  border-radius: var(--radius-lg);
  background: linear-gradient(140deg, var(--brand-400), var(--brand-600) 60%, var(--brand-700));
  box-shadow: var(--shadow-xs);
}
svg {
  width: 26px;
}
</style>
