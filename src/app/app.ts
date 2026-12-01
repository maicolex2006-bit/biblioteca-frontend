import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { BookApi, BookModel } from './services/book-api';
import { AuthorApi, AuthorModel } from './services/author-api';

type Panel = 'book' | 'author' | null;

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(document:keydown.escape)': 'closeBook()' }
})
export class App implements OnInit {
  private bookApi = inject(BookApi);
  private authorApi = inject(AuthorApi);

  books = signal<BookModel[]>([]);
  authors = signal<AuthorModel[]>([]);
  loading = signal(true);
  error = signal('');
  menuOpen = signal(false);
  panel = signal<Panel>(null);
  selected = signal<BookModel | null>(null);
  saving = signal(false);
  formError = signal('');
  dark = signal(false);
  filterAuthor = signal<string | null>(null);

  authorName = computed(() => {
    const names = new Map(this.authors().map((a) => [a._id, a.name]));
    return (id: string) => names.get(id) ?? 'Autor desconocido';
  });

  featured = computed(() => this.books().at(-1) ?? null);

  visibleBooks = computed(() => {
    const id = this.filterAuthor();
    return id ? this.books().filter((b) => b.authorId === id) : this.books();
  });

  filterName = computed(() => {
    const id = this.filterAuthor();
    return id ? this.authorName()(id) : '';
  });

  authorCards = computed(() =>
    this.authors().map((a, i) => ({
      ...a,
      count: this.books().filter((b) => b.authorId === a._id).length,
      color: this.spineColor(i)
    }))
  );

  private palette = ['#8c3b2e', '#2f5d62', '#c9873b', '#4a4e8a', '#6b7f3a', '#7a3b69', '#b5483a', '#2d4a3e'];

  constructor() {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('theme');
    } catch {
      saved = null;
    }
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    this.paint(saved ? saved === 'dark' : prefersDark);
  }

  ngOnInit() {
    this.bookApi.getAll().subscribe({
      next: (data) => {
        this.books.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No se pudo conectar con la biblioteca');
        this.loading.set(false);
      }
    });
    this.authorApi.getAll().subscribe({ next: (data) => this.authors.set(data) });
  }

  private paint(isDark: boolean) {
    this.dark.set(isDark);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }

  toggleTheme() {
    const next = !this.dark();
    this.paint(next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      /* sin almacenamiento disponible */
    }
  }

  private hash(text: string) {
    let h = 0;
    for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return h;
  }

  spineColor(i: number) {
    return this.palette[i % this.palette.length];
  }

  colorOf(b: BookModel) {
    return this.palette[this.hash(b.title) % this.palette.length];
  }

  patternOf(b: BookModel) {
    return this.hash(b.title + b.isbn) % 5;
  }

  initials(name: string) {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }

  tilt(e: MouseEvent) {
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${(-y * 14).toFixed(1)}deg`);
    el.style.setProperty('--ry', `${(x * 14).toFixed(1)}deg`);
    el.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(0)}%`);
    el.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(0)}%`);
    el.style.setProperty('--ty', '-8px');
  }

  untilt(e: MouseEvent) {
    const el = e.currentTarget as HTMLElement;
    for (const v of ['--rx', '--ry', '--gx', '--gy', '--ty']) el.style.removeProperty(v);
  }

  scrollRow(row: HTMLElement, dir: number) {
    row.scrollBy({ left: dir * 320, behavior: 'smooth' });
  }

  filterBy(id: string) {
    const next = this.filterAuthor() === id ? null : id;
    this.filterAuthor.set(next);
    if (next) {
      document.getElementById('coleccion')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  clearFilter() {
    this.filterAuthor.set(null);
  }

  openBook(b: BookModel) {
    this.selected.set(b);
    this.menuOpen.set(false);
  }

  closeBook() {
    this.selected.set(null);
  }

    deleteBook(id: string) {
    this.bookApi.setAvailable(id, false).subscribe({
      next: () => {
        this.books.update((list) =>
          list.map((b) => (b._id === id ? { ...b, available: false } : b))
        );
        const current = this.selected();
        if (current && current._id === id) {
          this.selected.set({ ...current, available: false });
        }
      },
      error: () => this.error.set('No se pudo eliminar el libro')
    });
  }

    restoreBook(id: string) {
    this.bookApi.setAvailable(id, true).subscribe({
      next: () => {
        this.books.update((list) =>
          list.map((b) => (b._id === id ? { ...b, available: true } : b))
        );
        const current = this.selected();
        if (current && current._id === id) {
          this.selected.set({ ...current, available: true });
        }
      },
      error: () => this.error.set('No se pudo restaurar el libro')
    });
  }

  authorOf(id: string) {
    return this.authors().find((a) => a._id === id);
  }

  open(p: Panel) {
    this.panel.set(p);
    this.menuOpen.set(false);
    this.formError.set('');
  }

  close() {
    this.panel.set(null);
  }

  saveAuthor(e: Event) {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const nationality = String(data.get('nationality') ?? '').trim();
    const birthText = String(data.get('birthYear') ?? '').trim();
    if (!name) {
      this.formError.set('Escribe el nombre del autor');
      return;
    }
    this.saving.set(true);
    this.authorApi
      .create({
        name,
        nationality: nationality || undefined,
        birthYear: birthText ? Number(birthText) : undefined
      })
      .subscribe({
        next: (a) => {
          this.authors.update((list) => [...list, a]);
          this.finish(form);
        },
        error: (err) => this.fail(err)
      });
  }

  saveBook(e: Event) {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const data = new FormData(form);
    const title = String(data.get('title') ?? '').trim();
    const isbn = String(data.get('isbn') ?? '').trim();
    const authorId = String(data.get('authorId') ?? '');
    const yearText = String(data.get('year') ?? '').trim();
    if (!title || !isbn || !authorId) {
      this.formError.set('Título, ISBN y autor son obligatorios');
      return;
    }
    this.saving.set(true);
    this.bookApi
      .create({ title, isbn, authorId, year: yearText ? Number(yearText) : undefined })
      .subscribe({
        next: (b) => {
          this.books.update((list) => [...list, b]);
          this.finish(form);
        },
        error: (err) => this.fail(err)
      });
  }

  private finish(form: HTMLFormElement) {
    form.reset();
    this.saving.set(false);
    this.panel.set(null);
  }

  private fail(err: { error?: { message?: string } }) {
    this.saving.set(false);
    this.formError.set(err?.error?.message ?? 'No se pudo guardar');
  }
}