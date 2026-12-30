"use client";

import { useLocalStorage } from "@opencut/services/storage/use-local-storage";
import { Button } from "../ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "../ui/dialog";

export function Onboarding() {
	const [hasSeenOnboarding, setHasSeenOnboarding] = useLocalStorage({
		key: "hasSeenOnboarding",
		defaultValue: false,
	});
	const handleClose = () => setHasSeenOnboarding({ value: true });

	return (
		<Dialog open={!hasSeenOnboarding} onOpenChange={handleClose}>
			<DialogContent className="sm:max-w-[425px]">
				<DialogBody className="space-y-4">
					<DialogTitle>Welcome to the video editor</DialogTitle>
					<DialogDescription>
						Import a clip, add it to the timeline, then press Export. Your project
						saves itself in this browser as you work.
					</DialogDescription>
					<Button onClick={handleClose} className="w-full">
						Start editing
					</Button>
				</DialogBody>
			</DialogContent>
		</Dialog>
	);
}
