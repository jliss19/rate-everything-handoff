import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import OpenAI from "openai";
import admin from "firebase-admin";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TAG_FILE_PATH = path.resolve(__dirname, "../src/master-tag-list.txt");
const DEFAULT_MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const DRY_RUN = process.env.TAGGING_DRY_RUN === "1";

const MASTER_TAG_LIMIT = 80; // guard against runaway tag files

const responseSchema = (tagList) => ({
  type: "json_schema",
  json_schema: {
    name: "tag_selection",
    schema: {
      type: "object",
      additionalProperties: false,
      required: ["tag"],
      properties: {
        tag: {
          description: "The single best matching tag from the approved list.",
          type: "string",
          enum: tagList
        },
        rationale: {
          description: "One sentence rationale for auditing.",
          type: "string"
        }
      }
    }
  }
});

const readMasterTags = async () => {
  const raw = await readFile(TAG_FILE_PATH, "utf8");
  const tags = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (tags.length === 0) {
    throw new Error("Master tag list is empty. Add tags to src/master-tag-list.txt.");
  }
  if (tags.length > MASTER_TAG_LIMIT) {
    throw new Error(
      `Master tag list contains ${tags.length} entries; cap it at ${MASTER_TAG_LIMIT} or adjust MASTER_TAG_LIMIT in scripts/assign-tags.mjs.`
    );
  }
  return tags;
};

const initFirebase = async () => {
  if (admin.apps.length > 0) {
    return admin.app();
  }

  const databaseURL =
    process.env.FIREBASE_DATABASE_URL || "https://rateeverything-8a8f0-default-rtdb.firebaseio.com";

  let credential;
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    credential = admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT));
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    const contents = await readFile(serviceAccountPath, "utf8");
    credential = admin.credential.cert(JSON.parse(contents));
  } else {
    console.warn(
      "Warning: No FIREBASE_SERVICE_ACCOUNT or GOOGLE_APPLICATION_CREDENTIALS provided; attempting application default credentials."
    );
    credential = admin.credential.applicationDefault();
  }

  try {
    return admin.initializeApp({ credential, databaseURL });
  } catch (error) {
    throw new Error(`Failed to initialize Firebase Admin SDK: ${error.message}`);
  }
};

const initOpenAI = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing OPENAI_API_KEY environment variable.");
  }
  return new OpenAI({ apiKey });
};

const extractText = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return JSON.stringify(value);
};

const buildPrompt = (item, tagList) => {
  const title = extractText(item.title);
  const summary = extractText(item.extract || item.description || "");
  const truncatedSummary = summary.length > 1200 ? `${summary.slice(0, 1200)}...` : summary;

  return [
    "Choose exactly one tag from the allowed list for this Wikipedia entry.",
    "Prefer the most specific option available.",
    "If nothing is perfect, pick the closest reasonable match.",
    "Tags:",
    tagList.map((tag) => `- ${tag}`).join("\n"),
    "Entry:",
    `Title: ${title || "(missing title)"}`,
    `Summary: ${truncatedSummary || "(no summary provided)"}`
  ].join("\n\n");
};

const parseResponse = (response) => {
  const outputText = response.output_text?.trim() ||
    response.output?.[0]?.content?.[0]?.text?.trim();
  if (!outputText) {
    throw new Error("OpenAI response did not include text output.");
  }

  let parsed;
  try {
    parsed = JSON.parse(outputText);
  } catch (error) {
    throw new Error(`Failed to parse OpenAI JSON response: ${error.message}\nRaw: ${outputText}`);
  }

  if (!parsed.tag) {
    throw new Error(`OpenAI response missing 'tag' field. Raw: ${outputText}`);
  }

  return { tag: parsed.tag, rationale: parsed.rationale || "" };
};

const classifyItem = async (client, item, tagList) => {
  const prompt = buildPrompt(item, tagList);
  const response = await client.responses.create({
    model: DEFAULT_MODEL,
    input: [
      {
        role: "system",
        content: "You are a meticulous taxonomy assistant for a rating website."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    temperature: 0,
    response_format: responseSchema(tagList)
  });

  return parseResponse(response);
};

const shouldSkip = (existingTags, tagList) => {
  if (!Array.isArray(existingTags) || existingTags.length === 0) {
    return false;
  }
  const normalized = existingTags.map((tag) => String(tag).trim()).filter(Boolean);
  if (normalized.length !== 1) {
    return false;
  }
  return tagList.includes(normalized[0]);
};

const main = async () => {
  const tagList = await readMasterTags();
  if (!tagList.every((tag) => /^[\p{L}0-9 .'-]+$/u.test(tag))) {
    console.warn("Warning: Some tags contain unusual characters. Double-check master-tag-list.txt if that is unexpected.");
  }

  const openai = initOpenAI();
  const firebaseApp = await initFirebase();
  const db = firebaseApp.database();

  const snapshot = await db.ref("items").once("value");
  if (!snapshot.exists()) {
    console.log("No items found in Firebase Realtime Database at /items. Nothing to tag.");
    return;
  }

  const items = snapshot.val();
  const entries = Object.entries(items);
  console.log(`Found ${entries.length} item(s). Starting classification using ${DEFAULT_MODEL}...`);

  const results = {
    updated: 0,
    skipped: 0,
    failed: 0
  };

  for (const [itemId, itemData] of entries) {
    try {
      if (!itemData) {
        console.warn(`Skipping item ${itemId}: empty payload.`);
        continue;
      }

      if (shouldSkip(itemData.tags, tagList)) {
        results.skipped += 1;
        continue;
      }

      const { tag, rationale } = await classifyItem(openai, itemData, tagList);

      console.log(`-> ${itemData.title || itemId}: ${tag}${rationale ? ` (${rationale})` : ""}`);

      if (DRY_RUN) {
        results.updated += 1;
        continue;
      }

      await db.ref(`items/${itemId}`).update({
        tags: [tag],
        updatedAt: Date.now()
      });

      results.updated += 1;
    } catch (error) {
      results.failed += 1;
      console.error(`Failed to classify item ${itemId}:`, error.message);
    }
  }

  console.log("");
  console.log("Tagging complete.");
  console.log(`Updated: ${results.updated}`);
  console.log(`Skipped (already tagged): ${results.skipped}`);
  console.log(`Failed: ${results.failed}`);

  await firebaseApp.delete();
};

main().catch((error) => {
  console.error("Fatal error while assigning tags:", error);
  process.exitCode = 1;
});
