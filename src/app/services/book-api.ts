import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface BookModel {
  _id?: string;
  title: string;
  isbn: string;
  authorId: string;
  year?: number;
  available?: boolean;
}

@Injectable({ providedIn: 'root' })
export class BookApi {
  private http = inject(HttpClient);
  private url = 'https://api-biblioteca-ft74.onrender.com/api/v1/books';

  getAll(): Observable<BookModel[]> {
    return this.http.get<BookModel[]>(this.url);
  }

  create(book: { title: string; isbn: string; authorId: string; year?: number }): Observable<BookModel> {
    return this.http.post<BookModel>(this.url, book);
  }

  deleteBook(idBook: string): Observable<object> {
    return this.http.delete(`${this.url}/${idBook}`);
  }

  setAvailable(idBook: string, available: boolean): Observable<BookModel> {
    return this.http.put<BookModel>(`${this.url}/${idBook}`, { available });
  }
}