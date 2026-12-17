import { expect, test, mock } from "bun:test";
import { CreditPopover } from "@/pages/admin/users/credit-popover";
import type { ActionUser, UserActions } from "@/pages/admin/users/use-user-actions";
import { installDom } from "@/tests/helpers/dom";

test("Enter confirms Korean composition before it submits a credit adjustment", async () => {
  const dom = await installDom();
  try {
    const adjustCredits = mock(async () => true);
    const actions = { isBusy: () => false, adjustCredits } as unknown as UserActions;
    const user = { id: 789, username: "한글", available: 10 } as ActionUser;
    const view = await dom.mount(
      <CreditPopover open user={user} actions={actions} onOpenChange={() => {}} render={<button />}>
        10
      </CreditPopover>,
    );
    try {
      const [amount, note] = document.querySelectorAll("input");
      await dom.type(amount, "5");
      await dom.type(note, "첫 작업 지급");
      const enter = async (isComposing: boolean) =>
        dom.act(async () => {
          note.dispatchEvent(
            new KeyboardEvent("keydown", { bubbles: true, key: "Enter", isComposing }),
          );
        });
      await enter(true);
      expect(adjustCredits).not.toHaveBeenCalled();
      await enter(false);
      expect(adjustCredits).toHaveBeenCalledWith(user, {
        mode: "add",
        amount: 5,
        note: "첫 작업 지급",
      });
    } finally {
      await view.unmount();
    }
  } finally {
    dom.restore();
  }
});
