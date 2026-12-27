import {
  bulkAssignLeadsAction,
  bulkImportCsvAction,
  createContactAction,
  createLeadAction,
  createSegmentAction,
  moveLeadStageAction,
} from "@/actions/leads";
import {
  createTemplateAction,
  sendOmnichannelMessageAction,
} from "@/actions/messaging";
import {
  createCampaignAction,
  createProductAction,
  createTaskAction,
  createTicketAction,
  createWorkflowAction,
  updateTaskStatusAction,
  updateTicketStatusAction,
} from "@/actions/operations";
import {
  addBlockedNumberAction,
  saveCallDispositionAction,
  saveIvrFlowAction,
  updateDidRoutingAction,
} from "@/actions/telephony";
import {
  addOrgHolidayAction,
  saveAiBotConfigAction,
  saveCrmSettingsAction,
  saveLeadSourceAction,
  saveLeadStageAction,
} from "@/actions/admin";

export const workspaceActions = {
  bulkAssignLeadsAction,
  bulkImportCsvAction,
  createContactAction,
  createLeadAction,
  createSegmentAction,
  moveLeadStageAction,
  createTemplateAction,
  sendOmnichannelMessageAction,
  createCampaignAction,
  createProductAction,
  createTaskAction,
  createTicketAction,
  createWorkflowAction,
  updateTaskStatusAction,
  updateTicketStatusAction,
  addBlockedNumberAction,
  saveCallDispositionAction,
  saveIvrFlowAction,
  updateDidRoutingAction,
  addOrgHolidayAction,
  saveAiBotConfigAction,
  saveCrmSettingsAction,
  saveLeadSourceAction,
  saveLeadStageAction,
};
