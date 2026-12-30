'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api';

export interface TodoCounts {
  pendingRatings: number;
  unhandledMessages: number;
}

interface TodoContextType {
  todo: TodoCounts;
  /** À rappeler après une action qui change ce qui reste à traiter. */
  refresh: () => void;
}

const EMPTY: TodoCounts = { pendingRatings: 0, unhandledMessages: 0 };
const TodoContext = createContext<TodoContextType>({ todo: EMPTY, refresh: () => {} });

/** Ce qui attend l'équipe (avis à valider, messages à traiter) : alimente les pastilles du menu. */
export function TodoProvider({ children }: { children: React.ReactNode }) {
  const [todo, setTodo] = useState<TodoCounts>(EMPTY);

  const refresh = useCallback(() => {
    api<TodoCounts>('/backoffice/todo')
      .then(setTodo)
      .catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return <TodoContext.Provider value={{ todo, refresh }}>{children}</TodoContext.Provider>;
}

export function useTodo() {
  return useContext(TodoContext);
}
