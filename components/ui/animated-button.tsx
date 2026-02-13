"use client"

import React, { ButtonHTMLAttributes, forwardRef } from 'react';
import { useLanguage } from "@/contexts/language-context"
import { PlusCircle } from "lucide-react"
import { GlassButton } from "@/components/ui/glass-button"

type AnimatedButtonProps = ButtonHTMLAttributes<HTMLButtonElement>

const AnimatedButton = forwardRef<HTMLButtonElement, AnimatedButtonProps>(({ className, ...props }, ref) => {
    const { t } = useLanguage()

    return (
        <GlassButton
            ref={ref}
            size="sm"
            className={className}
            {...props}
        >
            <PlusCircle className="h-4 w-4" />
            <span>{t("registerLoad") || "Register Load"}</span>
        </GlassButton>
    );
});

AnimatedButton.displayName = "AnimatedButton";

export default AnimatedButton;
