"use client";

import { Suspense } from "react";
import Board from "@/components/layout/Board";
import BottomBar from "@/components/ui/BottomBar";
import Button from "@/components/ui/Button";
import { steps } from "@/data/steps";
import { usePosterForm } from "@/hooks/usePosterForm";
import OpenPoster from "./OpenPoster";
import Result from "./Result";
import StepFinish from "./StepFinish";
import StepImage from "./StepImage";
import StepList from "./StepList";
import StepLogo from "./StepLogo";
import StepProduct from "./StepProduct";
import StepStyle from "./StepStyle";

/** The Generate page: 5 steps on the left, the result on the right. */
export default function PosterForm() {
  const form = usePosterForm();
  const { choices, change, step, goTo } = form;
  const last = step === steps.length - 1;

  return (
    <Board className="max-lg:rounded-tl-none lg:grid lg:grid-cols-[16.2rem_minmax(0,1fr)_24.3rem]">
      <Suspense>
        <OpenPoster open={form.open} />
      </Suspense>
      <StepList step={step} furthest={form.furthest} goTo={goTo} />
      <section
        aria-label={steps[step]}
        className={`flex flex-1 flex-col lg:px-9 lg:py-9 ${form.showResult ? "max-lg:hidden" : ""}`}
      >
        <div className="flex flex-col gap-4 max-lg:px-4 max-lg:pt-[1.125rem] max-lg:pb-4 lg:pb-5">
          {/* The key makes each step come in softly. */}
          <div key={step} className="flex animate-rise flex-col gap-4">
            {step === 0 && <StepImage choices={choices} change={change} />}
            {step === 1 && <StepProduct choices={choices} change={change} />}
            {step === 2 && <StepStyle choices={choices} change={change} />}
            {step === 3 && <StepLogo choices={choices} change={change} />}
            {step === 4 && (
              <StepFinish
                choices={choices}
                change={change}
                goTo={goTo}
                premium={form.premium}
              />
            )}
          </div>
          {last && form.missing && (
            <p className="text-sm text-accent-dark">{form.missing}</p>
          )}
          <p role="status" className="text-sm text-accent-dark empty:hidden">
            {form.busy ? (
              <span className="animate-pulse">{form.message}</span>
            ) : (
              form.message
            )}
          </p>
        </div>
        <BottomBar>
          {step > 0 && (
            <Button
              variant="outline"
              onClick={() => goTo(step - 1)}
              className="w-[7.5rem] lg:w-auto lg:border-transparent lg:px-3 lg:text-soft"
            >
              Back
            </Button>
          )}
          {last ? (
            <Button
              disabled={form.missing !== null || form.busy}
              onClick={form.generate}
              className="max-lg:flex-1 lg:min-w-[10.4rem]"
            >
              {form.busy
                ? "Generating..."
                : form.versions.length > 0
                  ? "Generate again"
                  : "Generate poster"}
            </Button>
          ) : (
            <Button
              onClick={() => goTo(step + 1)}
              className="ml-auto w-[7.5rem] lg:w-auto lg:min-w-[10.4rem]"
            >
              Next<span className="max-lg:hidden">: {steps[step + 1]}</span>
            </Button>
          )}
        </BottomBar>
      </section>
      <Result
        versions={form.versions}
        version={form.version}
        picked={form.picked}
        busy={form.busy}
        premium={form.premium}
        editMessage={form.editMessage}
        onEdit={form.edit}
        onPick={form.setPicked}
        onPickVersion={form.pickVersion}
        onAgain={form.generate}
        onBack={() => form.setShowResult(false)}
        className={form.showResult ? "" : "max-lg:hidden"}
      />
    </Board>
  );
}
