import { NextResponse } from "next/server";

type ApiErrorBody = {
  code: string;
  message: string;
};

type ListMeta = {
  page: number;
  pageSize: number;
  total: number;
};

export function apiData<T>(data: T, meta?: ListMeta) {
  return NextResponse.json(meta ? { data, meta } : { data });
}

export function apiError(status: number, error: ApiErrorBody) {
  return NextResponse.json(
    { error: { code: error.code, message: error.message } },
    { status },
  );
}
