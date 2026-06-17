import { BOOTHS, sortBooths } from '../data/eventFlow';
import { dlog, derror } from './debug';

// Booth ID mapping for multi-booth support
const BOOTH_IDS = {
  [BOOTHS.WORK_WINNING]: 1,
  [BOOTHS.FIELD_OPS]: 2,
  [BOOTHS.COMPLIANCE]: 3,
  [BOOTHS.SAFETY]: 4,
  [BOOTHS.KNOWLEDGE]: 5,
  [BOOTHS.INTEGRATION]: 6
};

// Helper functions for multi-booth support
function addBooth(set, boothName) {
  const id = BOOTH_IDS[boothName];
  if (id && Object.values(BOOTHS).includes(boothName)) {
    set.add(id);
    dlog('addBooth:', boothName, '→ ID:', id);
  } else {
    dlog('addBooth: invalid booth name:', boothName);
  }
}

function finalizeBooths(set) {
  // Priority order: [3,1,2,6,5,4] (compliance first)
  const priorityOrder = [3, 1, 2, 6, 5, 4];
  const sortedIds = priorityOrder.filter(id => set.has(id));
  
  const booths = sortedIds.map(id => {
    const boothName = Object.keys(BOOTH_IDS).find(name => BOOTH_IDS[name] === id);
    return { id, name: boothName };
  });
  
  dlog('finalizeBooths: set =', Array.from(set), '→ sorted booths =', booths);
  return booths;
}

// Enhanced booth mapping with debug logging
function boothFromArea(area) {
  const a = String(area || '').toLowerCase().trim();
  dlog('boothFromArea input:', a);
  if (['quotes','ppm','crm'].includes(a)) return BOOTHS.WORK_WINNING;
  if (['mobile','scheduling','stock'].includes(a)) return BOOTHS.FIELD_OPS;
  if (['reporting','compliance','apis'].includes(a)) return BOOTHS.COMPLIANCE;
  if (['lone worker','lone_worker','rams'].includes(a)) return BOOTHS.SAFETY;
  if (['integrations','ai','integrations / ai','integrations_ai'].includes(a)) return BOOTHS.INTEGRATION;
  if (['general help & training','help','training','licenses','marketplace','general_help'].includes(a)) return BOOTHS.KNOWLEDGE;
  dlog('boothFromArea fell through → KNOWLEDGE');
  return BOOTHS.KNOWLEDGE;
}

function boothFromOpsFocus(focus) {
  const f = String(focus || '').toLowerCase();
  dlog('boothFromOpsFocus input:', f);
  if (f.includes('winning_work') || f.includes('winning more work')) return BOOTHS.WORK_WINNING;
  if (f.includes('field_ops') || f.includes('field ops')) return BOOTHS.FIELD_OPS;
  if (f.includes('compliance')) return BOOTHS.COMPLIANCE;
  if (f.includes('safety')) return BOOTHS.SAFETY;
  if (f.includes('systems') || f.includes('ai')) return BOOTHS.INTEGRATION;
  if (f.includes('training') || f.includes('support')) return BOOTHS.KNOWLEDGE;
  dlog('boothFromOpsFocus fell through → KNOWLEDGE');
  return BOOTHS.KNOWLEDGE;
}

// Map issue area (from the "discuss_issue" spoke) → primary booth
function boothFromIssue(area) {
  dlog('boothFromIssue input:', area);
  switch (area) {
    case 'quotes':
    case 'ppm':
    case 'crm':
      return BOOTHS.WORK_WINNING; // Booth 1
    case 'mobile':
    case 'scheduling':
    case 'stock':
      return BOOTHS.FIELD_OPS; // Booth 2
    case 'reporting':
    case 'compliance':
    case 'apis':
      return BOOTHS.COMPLIANCE; // Booth 3
    case 'lone_worker':
    case 'rams':
      return BOOTHS.SAFETY; // Booth 4
    case 'general_help':
      return BOOTHS.KNOWLEDGE; // Booth 5
    case 'integrations_ai':
      return BOOTHS.INTEGRATION; // Booth 6
    default:
      dlog('boothFromIssue default → KNOWLEDGE');
      return BOOTHS.KNOWLEDGE; // Default to Knowledge & Support
  }
}

// Map workflow areas to booths
function boothFromWorkflow(area) {
  dlog('boothFromWorkflow input:', area);
  switch (area) {
    case 'quotes':
    case 'ppm':
    case 'crm':
      return BOOTHS.WORK_WINNING; // Booth 1
    case 'mobile':
    case 'scheduling':
    case 'stock':
      return BOOTHS.FIELD_OPS; // Booth 2
    case 'reporting':
    case 'compliance':
    case 'apis':
      return BOOTHS.COMPLIANCE; // Booth 3
    case 'lone_worker':
    case 'rams':
      return BOOTHS.SAFETY; // Booth 4
    case 'general_help':
    case 'out_of_hours':  // New case for out of hours call outs
      return BOOTHS.KNOWLEDGE; // Booth 5
    case 'integrations_ai':
      return BOOTHS.INTEGRATION; // Booth 6
    default:
      dlog('boothFromWorkflow default → WORK_WINNING');
      return BOOTHS.WORK_WINNING; // Default for general workflow improvements
  }
}

// Map Business Owner operational focus to booths
function boothFromOperationalFocus(focus) {
  dlog('boothFromOperationalFocus input:', focus);
  switch (focus) {
    case 'winning_work':
      return BOOTHS.WORK_WINNING; // Booth 1
    case 'field_operations':
      return BOOTHS.FIELD_OPS; // Booth 2
    case 'compliance_reporting':
      return BOOTHS.COMPLIANCE; // Booth 3
    case 'safety_risk':
      return BOOTHS.SAFETY; // Booth 4
    case 'staff_training':
      return BOOTHS.KNOWLEDGE; // Booth 5
    case 'systems_ai':
      return BOOTHS.INTEGRATION; // Booth 6
    default:
      dlog('boothFromOperationalFocus default → KNOWLEDGE');
      return BOOTHS.KNOWLEDGE; // Default to Knowledge & Support
  }
}

// Contracts Manager booth mapping
function getContractsManagerRecommendation(answers, meta) {
  dlog('getContractsManagerRecommendation called with:', answers);
  
  const boothSet = new Set();
  const reasons = Array.isArray(answers?.reason) ? answers.reason : [];
  
  // First, collect booths from spoke answers (efficiency gains, workflows, etc.)
  dlog('Contracts Manager: processing spoke answers');
  
  // Process efficiency gains spoke
  if (reasons.includes('discuss_efficiency_gains') && Array.isArray(answers.efficiency_areas) && answers.efficiency_areas.length > 0) {
    dlog('Contracts Manager: processing efficiency gains spoke');
    
    // Apply compliance rule: if ONLY compliance, return only Booth 3
    if (answers.efficiency_areas.length === 1 && answers.efficiency_areas[0] === 'compliance') {
      dlog('Contracts Manager efficiency_gains: only compliance → COMPLIANCE only');
      addBooth(boothSet, BOOTHS.COMPLIANCE);
    } else {
      // Multiple areas: add compliance if present, plus other relevant booths
      answers.efficiency_areas.forEach(area => {
        if (area === 'compliance') {
          dlog('Contracts Manager efficiency_gains: compliance included → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'quoting') {
          dlog('Contracts Manager efficiency_gains: quoting → WORK_WINNING');
          addBooth(boothSet, BOOTHS.WORK_WINNING);
        } else if (area === 'contracts') {
          dlog('Contracts Manager efficiency_gains: contracts → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'finance') {
          dlog('Contracts Manager efficiency_gains: finance → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'reporting_measuring') {
          dlog('Contracts Manager efficiency_gains: reporting → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'engineer_workflows') {
          dlog('Contracts Manager efficiency_gains: engineer_workflows → FIELD_OPS');
          addBooth(boothSet, BOOTHS.FIELD_OPS);
        } else if (area !== 'other') {
          dlog('Contracts Manager efficiency_gains: other area → KNOWLEDGE');
          addBooth(boothSet, BOOTHS.KNOWLEDGE);
        }
      });
    }
    
    // Capture efficiency areas in metadata
    meta.efficiencyAreas = [...answers.efficiency_areas];
    if (answers.efficiency_other_text && typeof answers.efficiency_other_text === 'string' && answers.efficiency_other_text.trim()) {
      meta.efficiencyAreas = meta.efficiencyAreas || [];
      meta.efficiencyAreas.push(`other:${answers.efficiency_other_text.trim()}`);
    }
  }
  
  // Process other spoke answers
  if (reasons.includes('discuss_issue') && answers.issue_area) {
    const booth = boothFromIssue(answers.issue_area);
    dlog('Contracts Manager issue_area →', answers.issue_area, '→', booth);
    addBooth(boothSet, booth);
  }
  
  if (reasons.includes('streamline_workflows') && Array.isArray(answers.workflows_areas) && answers.workflows_areas.length > 0) {
    answers.workflows_areas.forEach(area => {
      if (area !== 'other') {
        const booth = boothFromWorkflow(area);
        dlog('Contracts Manager workflows_area →', area, '→', booth);
        addBooth(boothSet, booth);
      }
    });
    meta.workflowsAreas = [...answers.workflows_areas];
  }
  
  if (reasons.includes('meet_team')) {
    dlog('Contracts Manager meet_team → KNOWLEDGE');
    addBooth(boothSet, BOOTHS.KNOWLEDGE);
    if (Array.isArray(answers.csm_topics) && answers.csm_topics.length > 0) {
      meta.csmTopics = [...answers.csm_topics];
    }
  }
  
  if (reasons.includes('discover_new_products')) {
    dlog('Contracts Manager discover_new_products → INTEGRATION');
    addBooth(boothSet, BOOTHS.INTEGRATION);
  }
  
  // Then, add booth from biggest_need if no spoke booths were found
  if (boothSet.size === 0 && answers.biggest_need) {
    let booth;
    
    switch (answers.biggest_need) {
      case 'automation':
      case 'integration':
        booth = BOOTHS.INTEGRATION; // Booth 6 for automation and integration
        break;
      case 'reporting_insights':
        booth = BOOTHS.COMPLIANCE; // Booth 3 for reporting and insights
        break;
      case 'training_support':
        booth = BOOTHS.KNOWLEDGE; // Booth 5 for training and support
        break;
      default:
        booth = BOOTHS.COMPLIANCE; // Default to compliance booth for contracts
    }
    
    dlog('Contracts Manager biggest_need →', answers.biggest_need, '→', booth);
    addBooth(boothSet, booth);
  }
  
  // Capture Contracts Manager specific metadata
  meta.contractsManagerProfile = {
    motivation: answers.contracts_motivation,
    contractVolume: answers.contract_volume,
    renewalsProcess: answers.renewals_process,
    complianceChallenges: answers.compliance_challenges,
    reportingMethods: answers.reporting_methods,
    biggestNeed: answers.biggest_need
  };

  // Final fallback if no booths were collected
  if (boothSet.size === 0) {
    dlog('Contracts Manager fallback → COMPLIANCE');
    addBooth(boothSet, BOOTHS.COMPLIANCE);
  }
  
  const booths = finalizeBooths(boothSet);
  
  // Create appropriate message based on booth count
  let message;
  if (booths.length > 1) {
    message = `Based on your contract management needs and selected interests, we recommend visiting the following booths:`;
  } else if (answers.biggest_need) {
    message = `Based on your contract management needs and focus on ${answers.biggest_need?.replace('_', ' ')}, we recommend visiting the following booth:`;
  } else {
    message = "Based on your responses, we recommend visiting the following booth:";
  }
  
  const result = {
    booths,
    primaryBooth: booths[0]?.id ?? null,
    message,
    ...(Object.keys(meta).length ? { meta } : {})
  };
  
  dlog('MULTI_BOOTH_RESULT', { booths, primaryBooth: result.primaryBooth });
  dlog('Contracts Manager result:', result);
  return result;
}

// Finance Manager booth mapping
function getFinanceManagerRecommendation(answers, meta) {
  dlog('getFinanceManagerRecommendation called with:', answers);
  
  const boothSet = new Set();
  const reasons = Array.isArray(answers?.reason) ? answers.reason : [];
  
  // First, collect booths from spoke answers (efficiency gains, workflows, etc.)
  dlog('Finance Manager: processing spoke answers');
  
  // Process efficiency gains spoke
  if (reasons.includes('discuss_efficiency_gains') && Array.isArray(answers.efficiency_areas) && answers.efficiency_areas.length > 0) {
    dlog('Finance Manager: processing efficiency gains spoke');
    
    // Apply compliance rule: if ONLY compliance, return only Booth 3
    if (answers.efficiency_areas.length === 1 && answers.efficiency_areas[0] === 'compliance') {
      dlog('Finance Manager efficiency_gains: only compliance → COMPLIANCE only');
      addBooth(boothSet, BOOTHS.COMPLIANCE);
    } else {
      // Multiple areas: add compliance if present, plus other relevant booths
      answers.efficiency_areas.forEach(area => {
        if (area === 'compliance') {
          dlog('Finance Manager efficiency_gains: compliance included → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'quoting') {
          dlog('Finance Manager efficiency_gains: quoting → WORK_WINNING');
          addBooth(boothSet, BOOTHS.WORK_WINNING);
        } else if (area === 'contracts') {
          dlog('Finance Manager efficiency_gains: contracts → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'finance') {
          dlog('Finance Manager efficiency_gains: finance → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'reporting_measuring') {
          dlog('Finance Manager efficiency_gains: reporting → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'engineer_workflows') {
          dlog('Finance Manager efficiency_gains: engineer_workflows → FIELD_OPS');
          addBooth(boothSet, BOOTHS.FIELD_OPS);
        } else if (area !== 'other') {
          dlog('Finance Manager efficiency_gains: other area → KNOWLEDGE');
          addBooth(boothSet, BOOTHS.KNOWLEDGE);
        }
      });
    }
    
    // Capture efficiency areas in metadata
    meta.efficiencyAreas = [...answers.efficiency_areas];
    if (answers.efficiency_other_text && typeof answers.efficiency_other_text === 'string' && answers.efficiency_other_text.trim()) {
      meta.efficiencyAreas = meta.efficiencyAreas || [];
      meta.efficiencyAreas.push(`other:${answers.efficiency_other_text.trim()}`);
    }
  }
  
  // Process other spoke answers
  if (reasons.includes('discuss_issue') && answers.issue_area) {
    const booth = boothFromIssue(answers.issue_area);
    dlog('Finance Manager issue_area →', answers.issue_area, '→', booth);
    addBooth(boothSet, booth);
  }
  
  if (reasons.includes('streamline_workflows') && Array.isArray(answers.workflows_areas) && answers.workflows_areas.length > 0) {
    answers.workflows_areas.forEach(area => {
      if (area !== 'other') {
        const booth = boothFromWorkflow(area);
        dlog('Finance Manager workflows_area →', area, '→', booth);
        addBooth(boothSet, booth);
      }
    });
    meta.workflowsAreas = [...answers.workflows_areas];
  }
  
  if (reasons.includes('meet_team')) {
    dlog('Finance Manager meet_team → KNOWLEDGE');
    addBooth(boothSet, BOOTHS.KNOWLEDGE);
    if (Array.isArray(answers.csm_topics) && answers.csm_topics.length > 0) {
      meta.csmTopics = [...answers.csm_topics];
    }
  }
  
  if (reasons.includes('discover_new_products')) {
    dlog('Finance Manager discover_new_products → INTEGRATION');
    addBooth(boothSet, BOOTHS.INTEGRATION);
  }
  
  // Then, add booth from finance motivation if no spoke booths were found
  if (boothSet.size === 0 && Array.isArray(answers.finance_motivation) && answers.finance_motivation.length > 0) {
    let booth;
    
    // Prioritize based on the most common finance needs
    if (answers.finance_motivation.includes('integrate_accounts') ||
        answers.finance_motivation.includes('approvals_automation')) {
      booth = BOOTHS.INTEGRATION; // Booth 6 for integrations and automation
    } else if (answers.finance_motivation.includes('better_reporting') ||
               answers.finance_motivation.includes('margin_control')) {
      booth = BOOTHS.COMPLIANCE; // Booth 3 for reporting and insights
    } else if (answers.finance_motivation.includes('streamline_invoicing') ||
               answers.finance_motivation.includes('reduce_time_to_invoice') ||
               answers.finance_motivation.includes('improve_cashflow')) {
      booth = BOOTHS.WORK_WINNING; // Booth 1 for work winning and customer management
    } else if (answers.finance_motivation.includes('training_support')) {
      booth = BOOTHS.KNOWLEDGE; // Booth 5 for training and support
    } else {
      booth = BOOTHS.COMPLIANCE; // Default to compliance booth for finance
    }
    
    dlog('Finance Manager motivation →', answers.finance_motivation, '→', booth);
    addBooth(boothSet, booth);
  }
  
  // Capture Finance Manager specific metadata
  meta.financeManagerProfile = {
    motivation: answers.finance_motivation,
    invoicesPerMonth: answers.invoices_per_month,
    dsoDays: answers.dso_days,
    accountingSystem: answers.accounting_system,
    integrationStatus: answers.integration_status,
    rejectedInvoicesRate: answers.rejected_invoices_rate,
    marginVisibility: answers.margin_visibility,
    approvalFlow: answers.approval_flow
  };

  // Final fallback if no booths were collected
  if (boothSet.size === 0) {
    dlog('Finance Manager fallback → COMPLIANCE');
    addBooth(boothSet, BOOTHS.COMPLIANCE);
  }
  
  const booths = finalizeBooths(boothSet);
  
  // Create appropriate message based on booth count
  let message;
  if (booths.length > 1) {
    message = `Based on your finance management goals and selected interests, we recommend visiting the following booths:`;
  } else if (Array.isArray(answers.finance_motivation) && answers.finance_motivation.length > 0) {
    message = `Based on your finance management goals and focus on ${answers.finance_motivation.join(', ').replace(/_/g, ' ')}, we recommend visiting the following booth:`;
  } else {
    message = "Based on your responses, we recommend visiting the following booth:";
  }
  
  const result = {
    booths,
    primaryBooth: booths[0]?.id ?? null,
    message,
    ...(Object.keys(meta).length ? { meta } : {})
  };
  
  dlog('MULTI_BOOTH_RESULT', { booths, primaryBooth: result.primaryBooth });
  dlog('Finance Manager result:', result);
  return result;
}

/**
 * Returns a recommendation object:
 * {
 *   booths: string[],             // e.g. ['Booth 1: The Work Winning & Customer Management']
 *   message?: string,             // friendly message (face_to_face / networking only)
 *   meta?: { csmTopics?: string[] } // selected CSM topics (if meet_csm spoke was answered)
 * }
 */
export function getRecommendation(answers) {
  try {
    dlog('getRecommendation input answers:', JSON.parse(JSON.stringify(answers)));
  } catch {
    dlog('getRecommendation input answers (stringify failed):', answers);
  }

  const meta = {};

  // Check if this is a Business Owner flow
  if (answers.role === 'business_owner') {
    dlog('Taking Business Owner path');
    return getBusinessOwnerRecommendation(answers, meta);
  }

  // Check if this is an Operations Manager flow
  if (answers.role === 'ops') {
    dlog('Taking Operations Manager path');
    return getOperationsManagerRecommendation(answers, meta);
  }

  // Check if this is a Contracts Manager flow
  if (answers.role === 'contracts') {
    dlog('Taking Contracts Manager path');
    return getContractsManagerRecommendation(answers, meta);
  }

  // Check if this is a Finance Manager flow
  if (answers.role === 'finance') {
    dlog('Taking Finance Manager path');
    return getFinanceManagerRecommendation(answers, meta);
  }

  // Multi-booth routing for non-role-specific flows
  const reasons = Array.isArray(answers?.reason) ? answers.reason : [];
  const boothSet = new Set();

  dlog('reasons[]:', reasons);

  // 1) If they ONLY selected face_to_face and/or networking → route to Booth 5
  const onlyF2FOrNetworking =
    reasons.length > 0 &&
    reasons.every(r => r === 'face_to_face' || r === 'networking');

  if (onlyF2FOrNetworking) {
    dlog('only F2F/Networking → message-only path');
    addBooth(boothSet, BOOTHS.KNOWLEDGE);
    const booths = finalizeBooths(boothSet);
    return {
      booths,
      primaryBooth: booths[0]?.id ?? null,
      message: "Great, good to see you! Please head to Booth 5: The Joblogic Knowledge & Support Bar for networking and to meet our teams and other customers."
    };
  }

  // 2) Highest priority: discuss_issue → map issue area (if provided)
  if (reasons.includes('discuss_issue') && answers.issue_area) {
    const booth = boothFromIssue(answers.issue_area);
    dlog('issue_area →', answers.issue_area, '→', booth);
    addBooth(boothSet, booth);
  }

  // 3) Streamline workflows → map each workflow area to appropriate booth
  if (reasons.includes('streamline_workflows')) {
    if (Array.isArray(answers.workflows_areas) && answers.workflows_areas.length > 0) {
      // Add booths based on specific workflow areas selected
      answers.workflows_areas.forEach(area => {
        if (area !== 'other') {
          const booth = boothFromWorkflow(area);
          dlog('workflows_area →', area, '→', booth);
          addBooth(boothSet, booth);
        }
      });
      meta.workflowsAreas = [...answers.workflows_areas];
    } else {
      // If no specific areas selected, default to Work Winning booth
      dlog('streamline_workflows selected but no areas chosen → default WORK_WINNING');
      addBooth(boothSet, BOOTHS.WORK_WINNING);
    }
    
    if (answers.workflows_other_text && typeof answers.workflows_other_text === 'string' && answers.workflows_other_text.trim()) {
      meta.workflowsAreas = meta.workflowsAreas || [];
      meta.workflowsAreas.push(`other:${answers.workflows_other_text.trim()}`);
    }
  }

  // 4) Meet the Joblogic team → always route to Booth 5 and capture topics if present
  if (reasons.includes('meet_team')) {
    dlog('meet_team → KNOWLEDGE');
    addBooth(boothSet, BOOTHS.KNOWLEDGE);
    // Capture their selected CSM topics (if the spoke was shown/answered)
    if (Array.isArray(answers.csm_topics) && answers.csm_topics.length > 0) {
      meta.csmTopics = [...answers.csm_topics];
    }
    // Optional free text if you collected it (e.g., answers.csm_other_text)
    if (answers.csm_other_text && typeof answers.csm_other_text === 'string' && answers.csm_other_text.trim()) {
      meta.csmTopics = meta.csmTopics || [];
      meta.csmTopics.push(`other:${answers.csm_other_text.trim()}`);
    }
  }

  // 5) Efficiency gains spoke → route based on selected areas with compliance rule
  if (reasons.includes('discuss_efficiency_gains')) {
    if (Array.isArray(answers.efficiency_areas) && answers.efficiency_areas.length > 0) {
      // Apply compliance rule: if ONLY compliance, return only Booth 3
      if (answers.efficiency_areas.length === 1 && answers.efficiency_areas[0] === 'compliance') {
        dlog('efficiency_gains: only compliance → COMPLIANCE only');
        addBooth(boothSet, BOOTHS.COMPLIANCE);
      } else {
        // Multiple areas: add compliance if present, plus other relevant booths
        answers.efficiency_areas.forEach(area => {
          if (area === 'compliance') {
            dlog('efficiency_gains: compliance included → COMPLIANCE');
            addBooth(boothSet, BOOTHS.COMPLIANCE);
          } else if (area === 'quoting') {
            dlog('efficiency_gains: quoting → WORK_WINNING');
            addBooth(boothSet, BOOTHS.WORK_WINNING);
          } else if (area === 'contracts') {
            dlog('efficiency_gains: contracts → COMPLIANCE');
            addBooth(boothSet, BOOTHS.COMPLIANCE);
          } else if (area === 'finance') {
            dlog('efficiency_gains: finance → COMPLIANCE');
            addBooth(boothSet, BOOTHS.COMPLIANCE);
          } else if (area === 'reporting_measuring') {
            dlog('efficiency_gains: reporting → COMPLIANCE');
            addBooth(boothSet, BOOTHS.COMPLIANCE);
          } else if (area === 'engineer_workflows') {
            dlog('efficiency_gains: engineer_workflows → FIELD_OPS');
            addBooth(boothSet, BOOTHS.FIELD_OPS);
          } else if (area !== 'other') {
            dlog('efficiency_gains: other area → KNOWLEDGE');
            addBooth(boothSet, BOOTHS.KNOWLEDGE);
          }
        });
      }
      
      // Capture efficiency areas in metadata
      meta.efficiencyAreas = [...answers.efficiency_areas];
      if (answers.efficiency_other_text && typeof answers.efficiency_other_text === 'string' && answers.efficiency_other_text.trim()) {
        meta.efficiencyAreas = meta.efficiencyAreas || [];
        meta.efficiencyAreas.push(`other:${answers.efficiency_other_text.trim()}`);
      }
    } else {
      // Fallback if no areas selected
      dlog('efficiency_gains: no areas selected → KNOWLEDGE');
      addBooth(boothSet, BOOTHS.KNOWLEDGE);
    }
  }

  // 6) Secondary intents from reasons
  if (reasons.includes('discover_new_products')) {
    dlog('discover_new_products → INTEGRATION');
    addBooth(boothSet, BOOTHS.INTEGRATION);
  }

  // 7) Fallback for Ops role via ops_focus (if router still hasn't picked)
  if (boothSet.size === 0 && answers.role === 'ops' && answers.ops_focus) {
    const booth = boothFromOpsFocus(answers.ops_focus);
    dlog('ops_focus fallback →', answers.ops_focus, '→', booth);
    addBooth(boothSet, booth);
    meta.source = 'ops_focus_fallback';
  }

  // 8) Final safe fallback
  if (boothSet.size === 0) {
    dlog('global fallback → KNOWLEDGE');
    addBooth(boothSet, BOOTHS.KNOWLEDGE);
    meta.source = meta.source || 'global_fallback';
  }

  const booths = finalizeBooths(boothSet);
  const result = {
    booths,
    primaryBooth: booths[0]?.id ?? null,
    message: "Here are the booths we recommend for you.",
    ...(Object.keys(meta).length ? { meta } : {})
  };
  
  dlog('MULTI_BOOTH_RESULT', { booths, primaryBooth: result.primaryBooth });
  dlog('getRecommendation result:', result);
  return result;
}

/**
 * Business Owner specific recommendation logic
 */
function getBusinessOwnerRecommendation(answers, meta) {
  dlog('getBusinessOwnerRecommendation called with:', answers);
  
  const boothSet = new Set();
  const reasons = Array.isArray(answers?.reason) ? answers.reason : [];
  
  // First, collect booths from spoke answers (efficiency gains, workflows, etc.)
  dlog('Business Owner: processing spoke answers');
  
  // Process efficiency gains spoke
  if (reasons.includes('discuss_efficiency_gains') && Array.isArray(answers.efficiency_areas) && answers.efficiency_areas.length > 0) {
    dlog('Business Owner: processing efficiency gains spoke');
    
    // Apply compliance rule: if ONLY compliance, return only Booth 3
    if (answers.efficiency_areas.length === 1 && answers.efficiency_areas[0] === 'compliance') {
      dlog('Business Owner efficiency_gains: only compliance → COMPLIANCE only');
      addBooth(boothSet, BOOTHS.COMPLIANCE);
    } else {
      // Multiple areas: add compliance if present, plus other relevant booths
      answers.efficiency_areas.forEach(area => {
        if (area === 'compliance') {
          dlog('Business Owner efficiency_gains: compliance included → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'quoting') {
          dlog('Business Owner efficiency_gains: quoting → WORK_WINNING');
          addBooth(boothSet, BOOTHS.WORK_WINNING);
        } else if (area === 'contracts') {
          dlog('Business Owner efficiency_gains: contracts → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'finance') {
          dlog('Business Owner efficiency_gains: finance → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'reporting_measuring') {
          dlog('Business Owner efficiency_gains: reporting → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'engineer_workflows') {
          dlog('Business Owner efficiency_gains: engineer_workflows → FIELD_OPS');
          addBooth(boothSet, BOOTHS.FIELD_OPS);
        } else if (area !== 'other') {
          dlog('Business Owner efficiency_gains: other area → KNOWLEDGE');
          addBooth(boothSet, BOOTHS.KNOWLEDGE);
        }
      });
    }
    
    // Capture efficiency areas in metadata
    meta.efficiencyAreas = [...answers.efficiency_areas];
    if (answers.efficiency_other_text && typeof answers.efficiency_other_text === 'string' && answers.efficiency_other_text.trim()) {
      meta.efficiencyAreas = meta.efficiencyAreas || [];
      meta.efficiencyAreas.push(`other:${answers.efficiency_other_text.trim()}`);
    }
  }
  
  // Process other spoke answers
  if (reasons.includes('discuss_issue') && answers.issue_area) {
    const booth = boothFromIssue(answers.issue_area);
    dlog('Business Owner issue_area →', answers.issue_area, '→', booth);
    addBooth(boothSet, booth);
  }
  
  if (reasons.includes('streamline_workflows') && Array.isArray(answers.workflows_areas) && answers.workflows_areas.length > 0) {
    answers.workflows_areas.forEach(area => {
      if (area !== 'other') {
        const booth = boothFromWorkflow(area);
        dlog('Business Owner workflows_area →', area, '→', booth);
        addBooth(boothSet, booth);
      }
    });
    meta.workflowsAreas = [...answers.workflows_areas];
  }
  
  if (reasons.includes('meet_team')) {
    dlog('Business Owner meet_team → KNOWLEDGE');
    addBooth(boothSet, BOOTHS.KNOWLEDGE);
    if (Array.isArray(answers.csm_topics) && answers.csm_topics.length > 0) {
      meta.csmTopics = [...answers.csm_topics];
    }
  }
  
  if (reasons.includes('discover_new_products')) {
    dlog('Business Owner discover_new_products → INTEGRATION');
    addBooth(boothSet, BOOTHS.INTEGRATION);
  }
  
  // Then, add booth from operational focus if no spoke booths were found
  if (boothSet.size === 0 && answers.operational_focus) {
    const booth = boothFromOperationalFocus(answers.operational_focus);
    dlog('Business Owner operational_focus →', answers.operational_focus, '→', booth);
    addBooth(boothSet, booth);
  }
  
  // Capture Business Owner specific metadata
  meta.businessOwnerProfile = {
    businessGrowth: answers.business_growth,
    workforceSize: answers.workforce_size,
    mobileAdoption: answers.mobile_adoption,
    efficiencyMeasurement: answers.efficiency_measurement,
    growthAmbition: answers.growth_ambition,
    operationalFocus: answers.operational_focus,
    invoicingIntegration: answers.invoicing_integration,
    decisionMaking: answers.decision_making
  };

  // Add spoke data if present
  if (answers.mobile_management_details) {
    meta.mobileManagementDetails = answers.mobile_management_details;
  }
  if (answers.accounts_package_name) {
    meta.accountsPackage = answers.accounts_package_name;
  }

  // Final fallback if no booths were collected
  if (boothSet.size === 0) {
    dlog('Business Owner fallback → KNOWLEDGE');
    addBooth(boothSet, BOOTHS.KNOWLEDGE);
  }
  
  const booths = finalizeBooths(boothSet);
  
  // Create appropriate message based on booth count
  let message;
  if (booths.length > 1) {
    message = `Based on your business profile and selected interests, we recommend visiting the following booths:`;
  } else if (answers.operational_focus) {
    message = `Based on your business profile and focus on ${answers.operational_focus?.replace('_', ' ')}, we recommend visiting the following booth:`;
  } else {
    message = "Based on your responses, we recommend visiting the following booth:";
  }
  
  const result = {
    booths,
    primaryBooth: booths[0]?.id ?? null,
    message,
    ...(Object.keys(meta).length ? { meta } : {})
  };
  
  dlog('MULTI_BOOTH_RESULT', { booths, primaryBooth: result.primaryBooth });
  dlog('Business Owner result:', result);
  return result;
}

/**
 * Operations Manager specific recommendation logic
 */
function getOperationsManagerRecommendation(answers, meta) {
  dlog('getOperationsManagerRecommendation called with:', answers);
  dlog('ops_focus value:', answers.ops_focus);
  
  const boothSet = new Set();
  const reasons = Array.isArray(answers?.reason) ? answers.reason : [];
  
  // First, collect booths from spoke answers (efficiency gains, workflows, etc.)
  dlog('Operations Manager: processing spoke answers');
  
  // Process efficiency gains spoke
  if (reasons.includes('discuss_efficiency_gains') && Array.isArray(answers.efficiency_areas) && answers.efficiency_areas.length > 0) {
    dlog('Operations Manager: processing efficiency gains spoke');
    
    // Apply compliance rule: if ONLY compliance, return only Booth 3
    if (answers.efficiency_areas.length === 1 && answers.efficiency_areas[0] === 'compliance') {
      dlog('Operations Manager efficiency_gains: only compliance → COMPLIANCE only');
      addBooth(boothSet, BOOTHS.COMPLIANCE);
    } else {
      // Multiple areas: add compliance if present, plus other relevant booths
      answers.efficiency_areas.forEach(area => {
        if (area === 'compliance') {
          dlog('Operations Manager efficiency_gains: compliance included → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'quoting') {
          dlog('Operations Manager efficiency_gains: quoting → WORK_WINNING');
          addBooth(boothSet, BOOTHS.WORK_WINNING);
        } else if (area === 'contracts') {
          dlog('Operations Manager efficiency_gains: contracts → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'finance') {
          dlog('Operations Manager efficiency_gains: finance → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'reporting_measuring') {
          dlog('Operations Manager efficiency_gains: reporting → COMPLIANCE');
          addBooth(boothSet, BOOTHS.COMPLIANCE);
        } else if (area === 'engineer_workflows') {
          dlog('Operations Manager efficiency_gains: engineer_workflows → FIELD_OPS');
          addBooth(boothSet, BOOTHS.FIELD_OPS);
        } else if (area !== 'other') {
          dlog('Operations Manager efficiency_gains: other area → KNOWLEDGE');
          addBooth(boothSet, BOOTHS.KNOWLEDGE);
        }
      });
    }
    
    // Capture efficiency areas in metadata
    meta.efficiencyAreas = [...answers.efficiency_areas];
    if (answers.efficiency_other_text && typeof answers.efficiency_other_text === 'string' && answers.efficiency_other_text.trim()) {
      meta.efficiencyAreas = meta.efficiencyAreas || [];
      meta.efficiencyAreas.push(`other:${answers.efficiency_other_text.trim()}`);
    }
  }
  
  // Process other spoke answers
  if (reasons.includes('discuss_issue') && answers.issue_area) {
    const booth = boothFromIssue(answers.issue_area);
    dlog('Operations Manager issue_area →', answers.issue_area, '→', booth);
    addBooth(boothSet, booth);
  }
  
  if (reasons.includes('streamline_workflows') && Array.isArray(answers.workflows_areas) && answers.workflows_areas.length > 0) {
    answers.workflows_areas.forEach(area => {
      if (area !== 'other') {
        const booth = boothFromWorkflow(area);
        dlog('Operations Manager workflows_area →', area, '→', booth);
        addBooth(boothSet, booth);
      }
    });
    meta.workflowsAreas = [...answers.workflows_areas];
  }
  
  if (reasons.includes('meet_team')) {
    dlog('Operations Manager meet_team → KNOWLEDGE');
    addBooth(boothSet, BOOTHS.KNOWLEDGE);
    if (Array.isArray(answers.csm_topics) && answers.csm_topics.length > 0) {
      meta.csmTopics = [...answers.csm_topics];
    }
  }
  
  if (reasons.includes('discover_new_products')) {
    dlog('Operations Manager discover_new_products → INTEGRATION');
    addBooth(boothSet, BOOTHS.INTEGRATION);
  }
  
  // Then, add booth from ops focus if no spoke booths were found
  if (boothSet.size === 0 && answers.ops_focus) {
    const booth = boothFromOpsFocus(answers.ops_focus);
    dlog('Operations Manager ops_focus →', answers.ops_focus, '→', booth);
    addBooth(boothSet, booth);
  }
  
  // Capture Operations Manager specific metadata
  meta.operationsManagerProfile = {
    jobsTrackingTool: answers.ops_jobs_tool,
    bottleneck: answers.ops_bottleneck,
    schedulingMethod: answers.ops_scheduling,
    kpiConfidence: answers.ops_kpis,
    businessAge: answers.biz_age,
    engineerCount: answers.ops_engineer_count,
    mobileAdoption: answers.ops_mobile_all,
    improvementFocus: answers.ops_focus
  };

  // Final fallback if no booths were collected
  if (boothSet.size === 0) {
    dlog('Operations Manager fallback → KNOWLEDGE');
    addBooth(boothSet, BOOTHS.KNOWLEDGE);
  }
  
  const booths = finalizeBooths(boothSet);
  
  // Create appropriate message based on booth count
  let message;
  if (booths.length > 1) {
    message = `Based on your operations profile and selected interests, we recommend visiting the following booths:`;
  } else if (answers.ops_focus) {
    message = `Based on your operations profile and focus on ${answers.ops_focus?.replace('_', ' ')}, we recommend visiting the following booth:`;
  } else {
    message = "Based on your responses, we recommend visiting the following booth:";
  }
  
  const result = {
    booths,
    primaryBooth: booths[0]?.id ?? null,
    message,
    ...(Object.keys(meta).length ? { meta } : {})
  };
  
  dlog('MULTI_BOOTH_RESULT', { booths, primaryBooth: result.primaryBooth });
  dlog('Operations Manager result:', result);
  return result;
}