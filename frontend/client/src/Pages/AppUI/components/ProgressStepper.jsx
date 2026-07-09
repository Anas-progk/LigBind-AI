import React from 'react';
import '../ui.css';

export default function ProgressStepper({ steps, currentStep, onStepClick }) {
  return (
    <div className="stepper-container">
      {steps.map((step, index) => {
        const isCompleted = index < currentStep;
        const isCurrent = index === currentStep;
        
        let circleClass = "upcoming";
        if (isCurrent) circleClass = "current";

        const StepIcon = step.icon;

        return (
          <React.Fragment key={index}>
            {/* Step Circle with Label */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', zIndex: 2 }}>
              <div 
                className={`step-circle ${circleClass}`}
                onClick={() => {
                  if (isCompleted && onStepClick) onStepClick(index);
                }}
                title={step.label}
              >
                <StepIcon size={24} />
              </div>
              <span className="caption-small" style={{ fontWeight: isCurrent ? 600 : 400, color: isCurrent ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {step.label}
              </span>
            </div>

            {/* Connector Line (except for last item) */}
            {index < steps.length - 1 && (
              <div 
                className={`step-connector ${index < currentStep ? 'completed' : 'incomplete'}`} 
                style={{ marginTop: '-1.5rem', zIndex: 1 }}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
