export const sampleNumbers = ["+1 202-555-0101", "+1 202-555-0102", "+1 202-555-0103"] as const;

export type PhoneSetup = {
  agents: {id: string; name: string}[];
  routes: {number: string; agent_id: string; published: boolean}[];
};
export type PhonePreview = {name: string; greeting: string; language: string};
