"use client";

import { useActionState, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { login, register, type AuthState } from "./actions";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? login : register, {});
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Full page load after sign-in so the bag and wishlist merge into the account.
  useEffect(() => {
    if (state.next) window.location.assign(state.next);
  }, [state.next]);

  const busy = pending || Boolean(state.next);
  const q = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <form action={action}>
      <input type="hidden" name="next" value={next} />
      <VStack gap={4}>
        {mode === "register" && <TextInput label="Full name" isRequired htmlName="name" autoComplete="name" value={name} onChange={setName} />}
        <TextInput label="Email" isRequired type="email" htmlName="email" autoComplete="email" inputMode="email" value={email} onChange={setEmail} />
        <TextInput
          label="Password"
          isRequired
          type="password"
          htmlName="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          description={mode === "register" ? "At least 8 characters." : undefined}
          value={password}
          onChange={setPassword}
        />
        {state.error && <Banner status="error" title={state.error} />}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          width="100%"
          label={busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          isLoading={busy}
        />
        <Text as="p" color="secondary" justify="center">
          {mode === "login" ? (
            <>New here? <Link href={`/register${q}`}>Create an account</Link></>
          ) : (
            <>Already have an account? <Link href={`/login${q}`}>Sign in</Link></>
          )}
        </Text>
      </VStack>
    </form>
  );
}
