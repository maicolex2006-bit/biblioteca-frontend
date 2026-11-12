import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface AuthorModel {
  _id: string;
  name: string;
  nationality?: string;
  birthYear?: number | null;
}

@Injectable({ providedIn: 'root' })
export class AuthorApi {
  private http = inject(HttpClient);
  private url = 'https://api-biblioteca-ft74.onrender.com/api/v1/authors';

  getAll(): Observable<AuthorModel[]> {
    return this.http.get<AuthorModel[]>(this.url);
  }

  create(author: { name: string; nationality?: string; birthYear?: number }): Observable<AuthorModel> {
    return this.http.post<AuthorModel>(this.url, author);
  }
}