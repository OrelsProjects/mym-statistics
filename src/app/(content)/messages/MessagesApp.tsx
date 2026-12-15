"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Message } from "@prisma/client";
import Loading from "@/components/ui/loading";
import { Button } from "@/components/ui/button";
import { selectAuth } from "@/lib/features/auth/authSlice";
import { useAppSelector } from "@/lib/hooks/redux";
import useMessage from "@/lib/hooks/useMessage";
import { toast } from "react-toastify";
import usePhonecall from "@/lib/hooks/usePhonecall";
import { MessagesContainer } from "@/app/(content)/messages/components/messagesContainer";
import { FoldersDropdown } from "@/app/(content)/messages/components/foldersDropdown";
import { EditMessageComponent } from "@/app/(content)/messages/components/editMessageDialog";
import { MessageActionsSheet, type MessageAction } from "@/app/(content)/messages/components/messageActionsSheet";
import { CopyToFolderDialog } from "@/app/(content)/messages/components/copyToFolderDialog";
import { copyMessageText, forwardMessageText } from "@/app/(content)/messages/components/messageShare";
import { NEW_MESSAGE_EVENT } from "@/app/(content)/messages/newMessageEvent";

interface MessagePageProps {}

const MessagePage: React.FC<MessagePageProps> = () => {
  const { getLatestOngoingCall } = usePhonecall();
  const { updateMessage, createMessage, copyMessageToFolder, deleteMessage } = useMessage();
  const { data, loadingData, folders } = useAppSelector(selectAuth);
  const [selectedFolderId, setSelectedFolder] = useState<string>("");
  const [messageToEdit, setMessageToEdit] = useState<Omit<
    Message,
    "createdAt"
  > | null>(null);
  const [actionMessage, setActionMessage] = useState<Omit<Message, "createdAt"> | null>(null);
  const [copyFolderMessage, setCopyFolderMessage] = useState<Omit<Message, "createdAt"> | null>(null);
  const [copyBusy, setCopyBusy] = useState(false);

  const openNewMessage = useCallback(() => {
    setMessageToEdit({
      id: "",
      userId: "",
      title: "",
      shortTitle: "",
      iconCode: null,
      body: "",
      position: 0,
      timesUsed: 0,
      isActive: true,
    });
  }, []);

  useEffect(() => {
    const onNew = () => openNewMessage();
    window.addEventListener(NEW_MESSAGE_EVENT, onNew);
    return () => window.removeEventListener(NEW_MESSAGE_EVENT, onNew);
  }, [openNewMessage]);

  const getLatestOngoingCallRef = useRef(getLatestOngoingCall);
  getLatestOngoingCallRef.current = getLatestOngoingCall;

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        getLatestOngoingCallRef.current();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    if (!selectedFolderId && folders.length) {
      setSelectedFolder(folders[0].id);
    }
  }, [data]);

  const selectedFolder = useMemo(() => {
    return folders.find(folder => folder?.id === selectedFolderId);
  }, [selectedFolderId]);

  const copyBody = useCallback(async (message: Omit<Message, "createdAt">) => {
    if (!message.body) {
      toast("אין טקסט להעתקה", { rtl: true });
      return;
    }
    const ok = await copyMessageText(message.body);
    toast(ok ? "הועתק" : "לא ניתן להעתיק את ההודעה", { rtl: true });
  }, []);

  const handleMessageClick = useCallback(
    (message: Omit<Message, "createdAt">) => {
      void copyBody(message);
    },
    [copyBody],
  );

  const handleMessageLongPress = useCallback((message: Omit<Message, "createdAt">) => {
    setActionMessage(message);
  }, []);

  const handleMessageDoubleClick = useCallback((message: Omit<Message, "createdAt">) => {
    setCopyFolderMessage(message);
  }, []);

  const handleAction = useCallback(
    (action: MessageAction, message: Omit<Message, "createdAt">) => {
      if (action === "copy") void copyBody(message);
      else if (action === "forward") {
        if (!message.body) {
          toast("אין טקסט להעברה", { rtl: true });
          return;
        }
        void forwardMessageText(message.body, message.title);
      } else if (action === "edit") setMessageToEdit(message);
      else if (action === "to-folder") setCopyFolderMessage(message);
    },
    [copyBody],
  );

  const handleCopyToFolder = useCallback(
    async (folderId: string) => {
      if (!copyFolderMessage) return;
      setCopyBusy(true);
      try {
        await copyMessageToFolder(copyFolderMessage, folderId);
        const name = folders.find(f => f.id === folderId)?.title ?? "התיקייה";
        toast(`ההודעה הועתקה ל«${name}»`, { rtl: true });
        setCopyFolderMessage(null);
      } catch (error: any) {
        const code = error?.response?.data?.error;
        toast(code === "same" ? "ההודעה כבר נמצאת בתיקייה הזו" : "שגיאה בהעתקה לתיקייה", { rtl: true });
      } finally {
        setCopyBusy(false);
      }
    },
    [copyFolderMessage, copyMessageToFolder, folders],
  );

  if (loadingData)
    return (
      <Loading
        spinnerClassName="w-20 h-20"
        className="messages-app phone-footer-nav w-full h-full flex items-center justify-center"
      />
    );

  const folderMessages = data.filter(
    message => message.folder?.id === selectedFolderId,
  );

  return (
    <div className="messages-app phone-footer-nav h-full w-full flex flex-col gap-4 pb-4 4k:pb-10" dir="rtl">
      <FoldersDropdown
        onFolderSelected={setSelectedFolder}
        selectedFolderId={selectedFolder?.id}
      />
      <MessagesContainer
        messages={folderMessages}
        handleMessageClick={handleMessageClick}
        handleMessageLongPress={handleMessageLongPress}
        handleMessageDoubleClick={handleMessageDoubleClick}
        handleOpenActions={setActionMessage}
      />
      <MessageActionsSheet
        message={actionMessage}
        onAction={handleAction}
        onClose={() => setActionMessage(null)}
      />
      <CopyToFolderDialog
        message={copyFolderMessage}
        folders={folders}
        sourceFolderId={selectedFolderId}
        busy={copyBusy}
        onCopy={handleCopyToFolder}
        onClose={() => { if (!copyBusy) setCopyFolderMessage(null); }}
      />
      {
        <EditMessageComponent
          open={!!messageToEdit}
          message={messageToEdit}
          onDelete={messageId => {
            try {
              deleteMessage(messageId);
              setMessageToEdit(null);
            } catch (error: any) {
              toast.error("שגיאה במחיקת ההודעה");
            }
          }}
          onCreate={({ folderId, ...message }) => {
            try {
              createMessage(message, folderId);
              setMessageToEdit(null);
            } catch (error: any) {
              toast.error("שגיאה ביצירת ההודעה");
            }
          }}
          folder={selectedFolder || null}
          onEdit={message => {
            const { id, folderId, oldFolderId, ...data } = message;
            try {
              updateMessage(data, id, folderId, oldFolderId);
              setMessageToEdit(null);
            } catch (error: any) {
              toast.error("שגיאה בעדכון ההודעה");
            }
          }}
          onClose={() => setMessageToEdit(null)}
        />
      }
      <Button
        variant="secondary"
        className="max-md:hidden 4k:py-8 4k:text-2xl"
        onClick={openNewMessage}
      >
        הוסף הודעה
      </Button>
    </div>
  );
};

export default MessagePage;
