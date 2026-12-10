import { startTransition, type FormEvent } from "react";

/** Submit without React's automatic form reset, so nothing typed is lost when the server refuses. */
export function keepValues(action: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => action(fd));
  };
}
