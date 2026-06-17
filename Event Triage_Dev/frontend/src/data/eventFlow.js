export const Q0 = {
  id: 'role',
  type: 'single',
  label: 'What best describes your role?',
  options: [
    { value: 'business_owner', label: 'Business Owner / Director' },
    { value: 'ops', label: 'Operations Manager' },
    { value: 'contracts', label: 'Contracts Manager' },
    { value: 'finance', label: 'Finance Manager' },
    { value: 'other', label: 'Other (Engineer, Admin, etc.)' }
  ]
};

export const Q1 = {
  id: 'reason',
  type: 'multi', // multi-select
  label: 'What is your big reason for attending?',
  options: [
    { value: 'meet_team', label: 'To meet the Joblogic team', spoke: 'csm' },
    { value: 'streamline_workflows', label: 'To see how I can streamline workflows', spoke: 'workflows' },
    { value: 'discover_new_products', label: 'To see what new products I could use' },
    { value: 'discuss_efficiency_gains', label: 'To discuss efficiency gains with Joblogic', spoke: 'efficiency_gains' },
    { value: 'discuss_issue', label: 'To discuss an issue I have', spoke: 'issue' }
  ]
};

// Business Owner Question Flow
export const BusinessOwnerFlow = {
  q1: {
    id: 'business_growth',
    type: 'single',
    label: 'How long have you been in business?',
    options: [
      { value: '0_1_years', label: '0–1 years' },
      { value: '1_5_years', label: '1–5 years' },
      { value: '5_10_years', label: '5–10 years' },
      { value: '10_15_years', label: '10–15 years' },
      { value: '15_plus_years', label: '15+ years' }
    ]
  },
  q2: {
    id: 'workforce_size',
    type: 'single',
    label: 'How many engineers do you currently employ?',
    options: [
      { value: '1', label: '1' },
      { value: '2_5', label: '2–5' },
      { value: '6_10', label: '6–10' },
      { value: '11_25', label: '11–25' },
      { value: '26_50', label: '26–50' },
      { value: '51_100', label: '51–100' },
      { value: '100_plus', label: '100+' }
    ]
  },
  q3: {
    id: 'mobile_adoption',
    type: 'single',
    label: 'Are all of your engineers using the Joblogic mobile app?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No', spoke: 'mobile_management' }
    ]
  },
  q4: {
    id: 'efficiency_measurement',
    type: 'multi',
    label: 'How do you currently measure efficiency in your business?',
    options: [
      { value: 'job_completion_times', label: 'Job completion times' },
      { value: 'customer_satisfaction', label: 'Customer satisfaction' },
      { value: 'engineer_utilisation', label: 'Engineer utilisation' },
      { value: 'cost_vs_revenue', label: 'Cost vs. revenue tracking' },
      { value: 'dont_measure', label: "We don't currently measure" }
    ]
  },
  q5: {
    id: 'growth_ambition',
    type: 'single',
    label: 'Where do you want to grow your business in the next 3–5 years?',
    options: [
      { value: 'expand_customers', label: 'Expand customer base' },
      { value: 'increase_workforce', label: 'Increase engineer workforce' },
      { value: 'improve_profitability', label: 'Improve profitability' },
      { value: 'diversify_services', label: 'Diversify services' },
      { value: 'unsure', label: 'Unsure' }
    ]
  },
  q6: {
    id: 'operational_focus',
    type: 'single',
    label: 'What area of your business do you feel has the greatest room for improvement?',
    options: [
      { value: 'winning_work', label: 'Winning more work (Quotes, CRM, PPM)' },
      { value: 'field_operations', label: 'Field operations (Scheduling, Mobile, Stock)' },
      { value: 'compliance_reporting', label: 'Compliance & Reporting' },
      { value: 'safety_risk', label: 'Safety & Risk (RAMs, Lone Worker)' },
      { value: 'systems_ai', label: 'Systems & AI Integrations' },
      { value: 'staff_training', label: 'Staff training / Support' }
    ]
  },
  q7: {
    id: 'invoicing_integration',
    type: 'single',
    label: 'Is your invoicing fully integrated with your accounts package?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No', spoke: 'accounts_package' }
    ]
  },
  q8: {
    id: 'decision_making',
    type: 'single',
    label: 'How do you typically make decisions about new systems or processes?',
    options: [
      { value: 'roi_cost_savings', label: 'Based on ROI / cost savings' },
      { value: 'customer_impact', label: 'Based on customer impact' },
      { value: 'operational_efficiency', label: 'Based on operational efficiency' },
      { value: 'compliance_needs', label: 'Based on compliance needs' },
      { value: 'ad_hoc', label: 'Ad-hoc' }
    ]
  }
};

// Operations Manager Question Flow
export const OperationsManagerFlow = {
  q1: {
    id: 'ops_jobs_tool',
    type: 'single',
    label: 'How do you currently track and manage jobs?',
    options: [
      { value: 'whiteboards', label: 'Whiteboards' },
      { value: 'spreadsheets', label: 'Spreadsheets' },
      { value: 'joblogic', label: 'Joblogic' },
      { value: 'other_software', label: 'Other software' }
    ]
  },
  q2: {
    id: 'ops_bottleneck',
    type: 'single',
    label: 'What is the biggest bottleneck in your daily operations?',
    options: [
      { value: 'scheduling_capacity', label: 'Scheduling capacity' },
      { value: 'job_allocation', label: 'Job allocation' },
      { value: 'communication_gaps', label: 'Communication gaps' },
      { value: 'reporting_visibility', label: 'Reporting visibility' },
      { value: 'other', label: 'Other' }
    ]
  },
  q3: {
    id: 'ops_scheduling',
    type: 'single',
    label: 'How do you currently manage scheduling?',
    options: [
      { value: 'manual', label: 'Manual' },
      { value: 'basic_tools', label: 'Basic tools' },
      { value: 'automated_system', label: 'Automated system' }
    ]
  },
  q4: {
    id: 'ops_kpis',
    type: 'single',
    label: 'How confident are you in tracking KPIs like job completion and SLA adherence?',
    options: [
      { value: 'very_confident', label: 'Very confident' },
      { value: 'somewhat_confident', label: 'Somewhat confident' },
      { value: 'not_confident', label: 'Not confident' },
      { value: 'dont_track', label: 'We don\'t track' }
    ]
  },
  q5: {
    id: 'biz_age',
    type: 'single',
    label: 'How long have you been in business?',
    options: [
      { value: '0_1_years', label: '0–1 years' },
      { value: '1_5_years', label: '1–5' },
      { value: '5_10_years', label: '5–10' },
      { value: '10_15_years', label: '10–15' },
      { value: '15_plus_years', label: '15+' }
    ]
  },
  q6: {
    id: 'ops_engineer_count',
    type: 'single',
    label: 'How many engineers do you currently employ?',
    options: [
      { value: '1', label: '1' },
      { value: '2_5', label: '2–5' },
      { value: '6_10', label: '6–10' },
      { value: '11_25', label: '11–25' },
      { value: '26_50', label: '26–50' },
      { value: '51_100', label: '51–100' },
      { value: '100_plus', label: '100+' }
    ]
  },
  q7: {
    id: 'ops_mobile_all',
    type: 'single',
    label: 'Are all of your engineers using the Joblogic mobile app?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' } // (later: spoke if "No")
    ]
  },
  q8: {
    id: 'ops_focus',
    type: 'single',
    label: 'Where is the biggest opportunity to improve operations?',
    // aligns with your new booths (final routing still handled by your router)
    options: [
      { value: 'winning_work', label: 'Winning more work (Quotes/CRM/PPM)' },      // → Booth 1
      { value: 'field_ops', label: 'Field ops (Scheduling/Mobile/Stock)' },     // → Booth 2
      { value: 'compliance_reporting', label: 'Compliance & Reporting' },                  // → Booth 3
      { value: 'safety_risk', label: 'Safety & Risk (RAMs/Lone Worker)' },        // → Booth 4
      { value: 'systems_ai', label: 'Systems & AI Integrations' },               // → Booth 6
      { value: 'staff_training', label: 'Staff training / Support' }                 // → Booth 5
    ]
  }
};

// Contracts Manager Flow
export const ContractsManagerFlow = {
  q1: {
    id: 'contracts_motivation',
    type: 'single',
    label: 'What motivated you to attend this event today?',
    options: [
      { value: 'best_practices', label: 'Learn about contract management best practices' },
      { value: 'compliance_support', label: 'Explore compliance and regulatory support' },
      { value: 'streamline_processes', label: 'See how Joblogic can streamline contract processes' },
      { value: 'discuss_challenges', label: 'Discuss contract-related challenges with experts' },
      { value: 'other', label: 'Other' }
    ]
  },
  q2: {
    id: 'contract_volume',
    type: 'single',
    label: 'How many active contracts does your business manage?',
    options: [
      { value: 'less_than_10', label: 'Less than 10' },
      { value: '10_50', label: '10–50' },
      { value: '51_200', label: '51–200' },
      { value: '201_500', label: '201–500' },
      { value: '500_plus', label: '500+' }
    ]
  },
  q3: {
    id: 'renewals_process',
    type: 'single',
    label: 'How structured is your process for contract renewals and reviews?',
    options: [
      { value: 'no_structure', label: 'We don\'t have a structured process' },
      { value: 'ad_hoc', label: 'Ad hoc depending on need' },
      { value: 'partially_structured', label: 'Partially structured' },
      { value: 'structured_manual', label: 'Well structured but manual' },
      { value: 'structured_automated', label: 'Fully structured and automated' }
    ]
  },
  q4: {
    id: 'compliance_challenges',
    type: 'single',
    label: 'Do you face challenges in staying compliant with customer or regulatory contract obligations?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
      { value: 'not_sure', label: 'Not sure' }
    ]
  },
  q5: {
    id: 'reporting_methods',
    type: 'single',
    label: 'How do you currently track and report on contract performance?',
    options: [
      { value: 'manual_spreadsheets', label: 'Manual spreadsheets' },
      { value: 'basic_reports', label: 'Basic system reports' },
      { value: 'integrated_dashboards', label: 'Integrated dashboards' },
      { value: 'no_tracking', label: 'We don\'t track performance' }
    ]
  },
  q6: {
    id: 'biggest_need',
    type: 'single',
    label: 'Where do you see the biggest opportunity for improving contract management?',
    options: [
      { value: 'automation', label: 'Automation of renewals and compliance checks' },
      { value: 'reporting_insights', label: 'Better reporting and insights' },
      { value: 'integration', label: 'Integration with finance and operations' },
      { value: 'training_support', label: 'Training and support for contract teams' }
    ]
  }
};

// Finance Manager Question Flow
export const FinanceManagerFlow = {
  q1: {
    id: 'finance_motivation',
    type: 'multi',
    label: 'What are you hoping to achieve today?',
    options: [
      { value: 'streamline_invoicing', label: 'Streamline invoicing' },
      { value: 'reduce_time_to_invoice', label: 'Reduce time-to-invoice' },
      { value: 'improve_cashflow', label: 'Improve cashflow (reduce DSO)' },
      { value: 'better_reporting', label: 'Better financial reporting & insights' },
      { value: 'integrate_accounts', label: 'Integrate with our accounts package' },
      { value: 'approvals_automation', label: 'Automate PO/invoice approvals' },
      { value: 'margin_control', label: 'Improve margin visibility/cost-to-serve' },
      { value: 'training_support', label: 'Training or help from our team' }
    ]
  },
  q2: {
    id: 'invoices_per_month',
    type: 'single',
    label: 'How many invoices do you issue per month?',
    options: [
      { value: 'less_than_50', label: '<50' },
      { value: '50_200', label: '50–200' },
      { value: '201_500', label: '201–500' },
      { value: '501_1000', label: '501–1000' },
      { value: '1000_plus', label: '1000+' }
    ]
  },
  q3: {
    id: 'dso_days',
    type: 'single',
    label: 'Your typical Days Sales Outstanding (DSO)?',
    options: [
      { value: 'less_than_20', label: '<20 days' },
      { value: '20_30', label: '20–30 days' },
      { value: '31_45', label: '31–45 days' },
      { value: '46_60', label: '46–60 days' },
      { value: '60_plus', label: '60+ days' },
      { value: 'not_sure', label: 'Not sure' }
    ]
  },
  q4: {
    id: 'accounting_system',
    type: 'single',
    label: 'What do you use for accounting?',
    options: [
      { value: 'quickbooks', label: 'QuickBooks' },
      { value: 'xero', label: 'Xero' },
      { value: 'sage', label: 'Sage' },
      { value: 'other', label: 'Other' },
      { value: 'none', label: 'None / Not decided' }
    ]
  },
  q5: {
    id: 'integration_status',
    type: 'single',
    label: 'Is Joblogic integrated to your accounts?',
    options: [
      { value: 'fully_integrated', label: 'Fully integrated' },
      { value: 'partially_integrated', label: 'Partially integrated' },
      { value: 'not_integrated', label: 'Not integrated' },
      { value: 'not_sure', label: 'Not sure' }
    ]
  },
  q6: {
    id: 'rejected_invoices_rate',
    type: 'single',
    label: 'How often are invoices rejected or queried?',
    options: [
      { value: 'rarely', label: 'Rarely (<2%)' },
      { value: 'sometimes', label: 'Sometimes (2–5%)' },
      { value: 'often', label: 'Often (6–10%)' },
      { value: 'regularly', label: 'Regularly (10%+)' },
      { value: 'not_sure', label: 'Not sure' }
    ]
  },
  q7: {
    id: 'margin_visibility',
    type: 'single',
    label: 'How do you see margin?',
    options: [
      { value: 'job_and_contract', label: 'By job and by contract' },
      { value: 'contract_only', label: 'By contract only' },
      { value: 'overall_only', label: 'Only overall business margin' },
      { value: 'no_visibility', label: 'We don\'t have margin visibility' }
    ]
  },
  q8: {
    id: 'approval_flow',
    type: 'single',
    label: 'Do you run a structured approval workflow for quotes/POs/invoices?',
    options: [
      { value: 'structured_system', label: 'Yes – structured in system' },
      { value: 'ad_hoc', label: 'Ad-hoc / offline' },
      { value: 'no_approval', label: 'No approval process' },
      { value: 'not_sure', label: 'Not sure' }
    ]
  }
};

// Placeholder spokes for Business Owner flow
export const BusinessOwnerSpokes = {
  mobile_management: {
    id: 'mobile_management_spoke',
    questions: [
      {
        id: 'mobile_management_details',
        type: 'text_long',
        label: 'How do you currently manage non-mobile staff?',
        placeholder: 'Please describe how you manage engineers who are not using the mobile app...'
      }
    ]
  },
  accounts_package: {
    id: 'accounts_package_spoke',
    questions: [
      {
        id: 'accounts_package_name',
        type: 'text',
        label: 'Which accounts package do you use?',
        placeholder: 'e.g., Sage, Xero, QuickBooks...'
      }
    ]
  }
};

export const Spokes = {
  issue: {
    id: 'issue_spoke',
    questions: [
      {
        id: 'issue_area',
        type: 'single',
        label: 'What is your issue regarding?',
        options: [
          { value: 'quotes', label: 'Quotes' },
          { value: 'ppm', label: 'PPM' },
          { value: 'crm', label: 'CRM' },
          { value: 'mobile', label: 'Mobile' },
          { value: 'scheduling', label: 'Scheduling' },
          { value: 'stock', label: 'Stock' },
          { value: 'reporting', label: 'Reporting' },
          { value: 'compliance', label: 'Compliance' },
          { value: 'apis', label: 'APIs' },
          { value: 'lone_worker', label: 'Lone worker' },
          { value: 'rams', label: 'RAMs' },
          { value: 'integrations_ai', label: 'Integrations / AI' },
          { value: 'general_help', label: 'General help & training' }
        ]
      },
      { id: 'issue_details', type: 'text_long', label: 'Please describe your issue' }
    ]
  },
  csm: {
    id: 'csm_spoke',
    questions: [
      {
        id: 'csm_topics',
        type: 'multi',
        label: 'What would you like to discuss with your Customer Success Manager today?',
        options: [
          { value: 'licensing', label: 'Licensing questions' },
          { value: 'marketplace', label: 'Marketplace apps' },
          { value: 'roadmap', label: 'New products on the roadmap' },
          { value: 'mobile', label: 'Starting to use the mobile app' },
          { value: 'training', label: 'Requesting training' },
          { value: 'other', label: 'Other (please specify)', freeText: true }
        ]
      }
    ]
  },
  workflows: {
    id: 'workflows_spoke',
    questions: [
      {
        id: 'workflows_areas',
        type: 'multi',
        label: 'Which workflows are you looking to streamline?',
        options: [
          { value: 'quotes', label: 'Quotes' },
          { value: 'ppm', label: 'PPM' },
          { value: 'crm', label: 'CRM' },
          { value: 'mobile', label: 'Mobile' },
          { value: 'scheduling', label: 'Scheduling' },
          { value: 'stock', label: 'Stock' },
          { value: 'reporting', label: 'Reporting' },
          { value: 'compliance', label: 'Compliance' },
          { value: 'apis', label: 'APIs' },
          { value: 'lone_worker', label: 'Lone worker' },
          { value: 'rams', label: 'RAMs' },
          { value: 'integrations_ai', label: 'Integrations / AI' },
          { value: 'general_help', label: 'General help & training' },
          { value: 'out_of_hours', label: 'Out of hours call outs' },
          { value: 'other', label: 'Other (please specify)', freeText: true }
        ]
      }
    ]
  },
  efficiency_gains: {
    id: 'efficiency_gains_spoke',
    questions: [
      {
        id: 'efficiency_areas',
        type: 'multi',
        label: 'Okay that sounds great, in which area do you feel you can make these gains?',
        options: [
          { value: 'quoting', label: 'Quoting' },
          { value: 'contracts', label: 'Contracts' },
          { value: 'service_delivery', label: 'Service Delivery' },
          { value: 'engineer_workflows', label: 'Engineer Workflows' },
          { value: 'compliance', label: 'Compliance' },
          { value: 'finance', label: 'Finance' },
          { value: 'reporting_measuring', label: 'Reporting & Measuring' },
          { value: 'other', label: 'Other', freeText: true }
        ]
      }
    ]
  },
  scheduling_details: {
    id: 'scheduling_details_spoke',
    questions: [
      {
        id: 'scheduling_focus_areas',
        type: 'multi',
        label: 'Which of these areas in Scheduling is your biggest focus right now?',
        options: [
          { value: 'mobile_usage', label: 'Improvements around mobile usage' },
          { value: 'ai_scheduling', label: 'Dynamic / AI-assisted scheduling' },
          { value: 'trades_skills', label: 'Trades/Areas & skill sets control' },
          { value: 'other', label: 'Other', freeText: true }
        ]
      }
    ]
  },
  quoting_details: {
    id: 'quoting_details_spoke',
    questions: [
      {
        id: 'quoting_focus_areas',
        type: 'multi',
        label: 'What part of quoting would you like to improve most?',
        options: [
          { value: 'speed_producing', label: 'Speed of producing quotes' },
          { value: 'standardising_templates', label: 'Standardising templates' },
          { value: 'integration_crm', label: 'Integration with CRM' },
          { value: 'tracking_conversion', label: 'Tracking conversion rates' },
          { value: 'other', label: 'Other', freeText: true }
        ]
      }
    ]
  },
  compliance_details: {
    id: 'compliance_details_spoke',
    questions: [
      {
        id: 'compliance_focus_areas',
        type: 'multi',
        label: 'What compliance challenges are you most focused on?',
        options: [
          { value: 'safety_certificates', label: 'Safety certificates' },
          { value: 'asset_management', label: 'Asset management' },
          { value: 'ppm_compliance', label: 'PPM compliance' },
          { value: 'audit_reporting', label: 'Audit reporting' },
          { value: 'other', label: 'Other', freeText: true }
        ]
      }
    ]
  }
};

export const BOOTHS = {
  WORK_WINNING: 'Booth 1: Winning Work & Customer Management',
  FIELD_OPS: 'Booth 2: Field Operations & Scheduling',
  COMPLIANCE: 'Booth 3: Compliance, Reporting & Insights',
  SAFETY: 'Booth 4: Safety & Risk Management',
  KNOWLEDGE: 'Booth 5: Joblogic Knowledge & Support Bar',
  INTEGRATION: 'Booth 6: Systems Integration & AI Innovation Zone'
};

// Helper function to sort booths by their booth number
export const sortBooths = (booths) => {
  return booths.sort((a, b) => {
    const aMatch = a.match(/Booth (\d+):/);
    const bMatch = b.match(/Booth (\d+):/);
    const aNum = aMatch ? parseInt(aMatch[1], 10) : Infinity;
    const bNum = bMatch ? parseInt(bMatch[1], 10) : Infinity;
    return aNum - bNum;
  });
};