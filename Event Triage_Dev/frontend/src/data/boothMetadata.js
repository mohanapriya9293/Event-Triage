// Additional booth metadata that doesn't affect existing boothEnum.js
export const BoothMetadata = {
    1: { 
        name: 'Field Operations',
        category: 'operations',
        description: 'Field service operations and management',
        preparationQuestions: [
            'Current field operation challenges?',
            'Team size and structure?',
            'Key efficiency goals?'
        ]
    },
    2: { 
        name: 'Compliance',
        category: 'regulatory',
        description: 'Regulatory compliance and documentation',
        preparationQuestions: [
            'Industry-specific regulations?',
            'Current compliance processes?',
            'Documentation requirements?'
        ]
    },
    3: { 
        name: 'Safety',
        category: 'regulatory',
        description: 'Workplace safety and risk prevention',
        preparationQuestions: [
            'Current safety protocols?',
            'Incident reporting process?',
            'Safety training needs?'
        ]
    },
    4: { 
        name: 'Risk Management',
        category: 'regulatory',
        description: 'Risk assessment and mitigation',
        preparationQuestions: [
            'Primary risk concerns?',
            'Current risk management approach?',
            'Insurance requirements?'
        ]
    },
    5: { 
        name: 'Joblogic Knowledge & Support Bar',
        category: 'support',
        description: 'Product support and knowledge base',
        preparationQuestions: [
            'Current system usage?',
            'Specific support needs?',
            'Training requirements?'
        ]
    },
    6: { 
        name: 'System Integrations',
        category: 'technical',
        description: 'Integration with other systems',
        preparationQuestions: [
            'Current integrations?',
            'Integration needs?',
            'Technical requirements?'
        ]
    }
};

export const getBoothMetadata = (boothNumber) => {
    return BoothMetadata[boothNumber] || null;
};

export const getPreparationQuestions = (boothNumber) => {
    return BoothMetadata[boothNumber]?.preparationQuestions || [];
};