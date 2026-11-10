import { Component, OnInit, inject, signal } from '@angular/core';
import { BookApi, BookModel } from './services/book-api';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private api = inject(BookApi);
  books = signal<BookModel[]>([]);
  error = signal('');

  ngOnInit() {
    this.api.getAll().subscribe({
      next: (data) => this.books.set(data),
      error: () => this.error.set('No se pudieron cargar los libros')
    });
  }
}
