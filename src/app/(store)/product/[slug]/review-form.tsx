"use client";

import { useActionState, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { submitReview, type ReviewState } from "./actions";

export function ReviewForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(submitReview, {});
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  if (state.ok) return <Text color="accent">Thank you! Your review is now live.</Text>;

  return (
    <form action={action}>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <VStack gap={4}>
        <VStack gap={2} role="group" aria-label="Your rating">
          <Text type="label">Your rating</Text>
          <HStack gap={1}>
            {[1, 2, 3, 4, 5].map((n) => (
              <ToggleButton key={n} size="sm" label={`${n} star${n > 1 ? "s" : ""}`} isPressed={n === rating} onPressedChange={() => setRating(n)}>
                <span className={n <= rating ? "text-gold" : "opacity-30"}>★</span>
              </ToggleButton>
            ))}
          </HStack>
        </VStack>
        <TextInput label="Title" isOptional htmlName="title" value={title} onChange={(v) => setTitle(v.slice(0, 80))} />
        <TextArea label="Your review" isRequired htmlName="body" value={body} onChange={(v) => setBody(v.slice(0, 1500))} description="At least 10 characters." />
        {state.error && <Text color="accent" role="alert">{state.error}</Text>}
        <Button type="submit" variant="primary" width="100%" label="Post review" isLoading={pending} />
      </VStack>
    </form>
  );
}
