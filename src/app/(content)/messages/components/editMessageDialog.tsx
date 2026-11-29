import { FoldersDropdown } from "@/app/(content)/messages/components/foldersDropdown";
import { IconPicker } from "@/app/(content)/messages/components/iconPicker";
import { resolveIconSelection } from "@/app/(content)/icons/iconBank";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TopicIconDisc } from "@/components/ui/topicIcon";
import { FolderNoCreatedAt } from "@/models/folder";
import { Message } from "@prisma/client";
import { useFormik } from "formik";
import { useMemo, useEffect, useState } from "react";
import { toast } from "react-toastify";

export const EditMessageComponent = ({
  open,
  message,
  folder,
  onEdit,
  onDelete,
  onCreate,
  onClose,
}: {
  open: boolean;
  message: Omit<Message, "createdAt"> | null;
  folder: FolderNoCreatedAt | null;
  onDelete: (messageId: string) => void;
  onCreate: ({
    title,
    shortTitle,
    body,
    folderId,
    position,
  }: {
    title: string;
    shortTitle: string;
    body: string;
    folderId: string;
    position: number;
  }) => void;
  onEdit: ({
    title,
    shortTitle,
    body,
    position,
    folderId,
    id,
    oldFolderId,
  }: {
    title: string;
    shortTitle: string;
    body: string;
    position: number;
    folderId: string;
    id: string;
    oldFolderId?: string;
  }) => void;
  onClose: () => void;
}) => {
  const isEdit = useMemo(() => !!message?.title, [message]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const formik = useFormik({
    initialValues: {
      title: message?.title || "",
      shortTitle: message?.shortTitle || "",
      body: message?.body || "",
      folderId: folder?.id || "",
      position: message?.position || 0,
      oldFolderId: folder?.id,
    },
    onSubmit: values => {
      if (!values.folderId) {
        toast.error("נא לבחור תיקיה");
        return;
      }
      if (!values.shortTitle.trim()) {
        toast.error("נא לבחור אייקון");
        return;
      }
      const { oldFolderId, ...messageNoOldFolderId } = values;
      if (isEdit && message) {
        onEdit({
          ...messageNoOldFolderId,
          id: message.id,
          oldFolderId: values.oldFolderId,
        });
      } else {
        onCreate(messageNoOldFolderId);
      }
    },
  });

  const selectedIcon = resolveIconSelection(formik.values.shortTitle);

  useEffect(() => {
    formik.setValues({
      title: message?.title || "",
      shortTitle: message?.shortTitle || "",
      body: message?.body || "",
      position: message?.position || 0,
      folderId: folder?.id || "",
      oldFolderId: folder?.id || "",
    });
    setPickerOpen(false);
  }, [message, folder]);

  useEffect(() => {
    if (!open) setPickerOpen(false);
  }, [open]);

  const shortTitlePreview = selectedIcon
    ? selectedIcon.topic.pickLabel
    : formik.values.shortTitle || "בחרו אייקון";

  return (
    <Dialog
      open={open}
      onOpenChange={value => {
        if (!value) onClose();
      }}
    >
      <DialogContent
        closeOnOutsideClick={false}
        className={`4k:w-[80%] 4k:aspect-video 4k:max-w-full relative flex flex-col max-h-[90dvh] overflow-x-hidden overflow-y-hidden ${
          pickerOpen ? "h-[90dvh]" : ""
        }`}
      >
        <form
          onSubmit={formik.handleSubmit}
          className="min-h-0 flex-1 overflow-y-auto flex flex-col gap-4 justify-start"
          dir="rtl"
        >
          <DialogTitle dir="rtl" className="mt-8 4k:text-6xl">
            עריכת הודעה
          </DialogTitle>
          <FoldersDropdown
            onFolderSelected={folderId =>
              formik.setFieldValue("folderId", folderId)
            }
            selectedFolderId={formik.values.folderId}
          />

          <Input
            label="כותרת"
            name="title"
            value={formik.values.title}
            onChange={formik.handleChange}
            required
            className="4k:text-2xl"
          />
          <div className="flex flex-col gap-0 w-full">
            <label className="text-sm 4k:text-4xl text-foreground">אייקון</label>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="mt-1 flex h-11 w-full items-center gap-3 rounded-md border border-input bg-transparent px-3 text-right shadow-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/60 dark:bg-dark-bg"
              aria-haspopup="dialog"
              aria-expanded={pickerOpen}
            >
              {selectedIcon ? (
                <TopicIconDisc
                  iconName={selectedIcon.iconName}
                  hue={selectedIcon.hue}
                  size={32}
                  iconSize={16}
                  label={selectedIcon.topic.pickLabel}
                />
              ) : (
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-input text-xs text-muted-foreground">
                  +
                </span>
              )}
              <span
                className={
                  formik.values.shortTitle
                    ? "text-sm"
                    : "text-sm italic text-muted-foreground"
                }
              >
                {shortTitlePreview}
              </span>
            </button>
          </div>
          <Textarea
            label="תוכן"
            name="body"
            value={formik.values.body}
            onChange={formik.handleChange}
            rows={10}
            required
          />
          <Button type="submit">שמור</Button>
          {isEdit && (
            <Button
              variant="link"
              className="text-destructive"
              onClick={() => {
                if (message) onDelete(message.id);
              }}
            >
              מחק
            </Button>
          )}
        </form>
        {pickerOpen ? (
          <IconPicker
            onSelect={iconId => {
              formik.setFieldValue("shortTitle", iconId);
              setPickerOpen(false);
            }}
            onClose={() => setPickerOpen(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
