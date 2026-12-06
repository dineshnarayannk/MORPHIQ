import { z } from 'zod'
import {
  INTENT_ACTIONS,
  INTENT_ENTITIES,
  INTENT_REQUIRED_DATA,
  INTENT_TYPES,
  INTENT_VISUALIZATIONS,
} from './intent.types'

const filterValueSchema = z.union([
  z.string().trim().max(100),
  z.number(),
  z.boolean(),
  z.null(),
])

export const structuredIntentSchema = z
  .object({
    intent: z.enum(INTENT_TYPES),
    action: z.enum(INTENT_ACTIONS),
    entity: z.enum(INTENT_ENTITIES),
    metric: z.string().trim().min(1).max(60).nullable(),
    filters: z.record(z.string().trim().min(1).max(40), filterValueSchema),
    groupBy: z.array(z.string().trim().min(1).max(40)).max(5),
    sort: z.object({
      field: z.string().trim().min(1).max(40).nullable(),
      direction: z.enum(['asc', 'desc']).nullable(),
    }),
    limit: z.number().int().min(1).max(100).nullable(),
    requiredData: z.array(z.enum(INTENT_REQUIRED_DATA)).max(4),
    visualization: z.enum(INTENT_VISUALIZATIONS).nullable(),
    confidence: z.number().min(0).max(1),
    needsClarification: z.boolean(),
    clarificationQuestion: z.string().trim().min(1).max(240).nullable(),
    reasoning: z.string().trim().min(1).max(320),
  })
  .superRefine((data, ctx) => {
    if (data.needsClarification && !data.clarificationQuestion) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['clarificationQuestion'],
        message: 'clarificationQuestion is required when needsClarification is true',
      })
    }
  })

export const understandIntentRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Please enter a message to analyze')
    .max(500, 'Message cannot exceed 500 characters'),
})

export const clarifyIntentRequestSchema = z.object({
  originalMessage: z
    .string()
    .trim()
    .min(1, 'Original message is required')
    .max(500, 'Original message cannot exceed 500 characters'),
  previousIntent: structuredIntentSchema,
  clarification: z
    .string()
    .trim()
    .min(1, 'Please provide clarification details')
    .max(500, 'Clarification cannot exceed 500 characters'),
})
