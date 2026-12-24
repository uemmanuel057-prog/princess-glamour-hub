import { z } from "zod";
import { NIGERIAN_STATES } from "./site";

export const cartInputSchema = z
  .array(z.object({ variantId: z.string().min(1).max(64), quantity: z.number().int().min(1).max(99) }))
  .max(50);

const phone = z
  .string()
  .trim()
  .regex(/^(\+?234|0)[789][01]\d{8}$/, "Enter a valid Nigerian phone number, e.g. 0901 816 6066")
  .or(z.string().trim().regex(/^\+?\d{10,15}$/, "Enter a valid phone number"));

export const checkoutSchema = z.object({
  items: cartInputSchema.min(1, "Your bag is empty"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  customerName: z.string().trim().min(2, "Enter your full name").max(80),
  phone: z.preprocess((v) => (typeof v === "string" ? v.replace(/[\s-]/g, "") : v), phone),
  addressLine: z.string().trim().min(5, "Enter your delivery address").max(200),
  city: z.string().trim().min(2, "Enter your city or town").max(60),
  state: z.enum(NIGERIAN_STATES as [string, ...string[]], { message: "Choose your state" }),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  promoCode: z.string().trim().max(32).optional().or(z.literal("")),
  isReseller: z.boolean().optional(),
  paymentMethod: z.enum(["PAYSTACK", "MONIEPOINT", "MONIEPOINT_TRANSFER"]),
  saveAddress: z.boolean().optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters").max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(80).optional(),
  body: z.string().trim().min(10, "Tell us a little more (at least 10 characters)").max(1500),
});

export const wholesaleSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  phone: z.string().trim().min(7, "Enter your phone number").max(20),
  email: z.string().trim().email().optional().or(z.literal("")),
  businessName: z.string().trim().max(100).optional(),
  location: z.string().trim().min(2, "Where are you based?").max(100),
  interests: z.string().trim().min(2, "Which items are you interested in?").max(300),
  budget: z.string().trim().max(60).optional(),
  message: z.string().trim().max(1000).optional(),
});
