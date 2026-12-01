import { HttpParams } from '@angular/common/http';
import { PageQuery } from '../models/api.models';

export function buildPageParams(query?: PageQuery): HttpParams {
  let params = new HttpParams();
  if (query?.page !== undefined) {
    params = params.set('page', String(query.page));
  }
  if (query?.size !== undefined) {
    params = params.set('size', String(query.size));
  }
  if (query?.sort) {
    params = params.set('sort', query.sort);
  }
  return params;
}
