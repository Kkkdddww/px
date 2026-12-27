// 공지사항. 글자 수는 20270113000000_news.sql의 check와 같아야 한다.
import { getSupabase } from "./supabase";

export const TITLE_MAX = 40;
export const BODY_MAX = 1000;
export interface News {
  id: string;
  title: string;
  body: string;
  /** 첫 화면에 보이기. 많아야 하나다. */
  top: boolean;
  created_at: string;
}

/** 새 글부터. 샘플 모드에는 공지가 없다. */
export async function loadNews(): Promise<News[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("news_list");
  if (error) throw new Error(error.message);
  return data as News[];
}

/** 쓰고 지우는 함수는 lib/admin.ts에 있다. */
export type NewsInput = Pick<News, "title" | "body" | "top"> & { id: string | null };

/** 글 속 주소를 누를 수 있게 나눈다. 홀수 번째가 주소다. */
export const splitLinks = (text: string) => text.split(/(https?:\/\/[^\s<>"')\]]*[^\s<>"')\].,!?])/g);
