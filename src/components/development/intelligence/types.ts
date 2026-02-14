export type Tier = "instant" | "deep";

export interface FollowUp {
  label: string;
  promptKey: string;
  contextAnswerable: boolean;
}

export interface IntelligenceResponse {
  analysis: string;
  implications?: string[];
  bottomLine: string;
  webSources?: Array<{
    publisher: string;
    title: string;
    url: string;
  }>;
  followUps?: FollowUp[];
  creditsUsed: number;
  creditsRemaining: number;
}
