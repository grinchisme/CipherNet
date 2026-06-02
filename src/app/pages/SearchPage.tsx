import React, { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router';
import { SearchBar } from '../components/messaging/SearchBar';
import { UserAvatar } from '../components/messaging/UserAvatar';
import { EmptyState } from '../components/messaging/EmptyState';
import { ArrowLeft, ArrowRight, Check, Search as SearchIcon, Users, UserPlus } from 'lucide-react';
import { cn } from '../components/ui/utils';
import { searchUsers, type ApiUser } from '../../shared/api/users';
import { createChat, createGroupChat } from '../../shared/api/chats';
import { Button } from '../components/ui/button';
import { Checkbox } from '../components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import type { MainLayoutOutletContext } from './MainLayout';
import type { User } from '../types';

function mapApiUserToUiUser(user: ApiUser): User {
  return {
    id: String(user.id),
    username: user.username,
    displayName: user.display_name,
    status: 'online',
  };
}

export function SearchPage() {
  const navigate = useNavigate();
  const { authUser, reloadChats } = useOutletContext<MainLayoutOutletContext>();
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [creatingChatId, setCreatingChatId] = useState<string | null>(null);
  const [isGroupDialogOpen, setIsGroupDialogOpen] = useState(false);
  const [groupStep, setGroupStep] = useState<1 | 2 | 3>(1);
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const [groupUsers, setGroupUsers] = useState<User[]>([]);
  const [groupKnownUsers, setGroupKnownUsers] = useState<Record<string, User>>({});
  const [isLoadingGroupUsers, setIsLoadingGroupUsers] = useState(false);
  const [groupSelection, setGroupSelection] = useState<string[]>([]);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupError, setGroupError] = useState('');
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);

  useEffect(() => {
    const trimmedQuery = searchQuery.trim();

    if (!trimmedQuery) {
      setUsers([]);
      setError('');
      setIsLoading(false);
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      try {
        setIsLoading(true);
        setError('');
        const response = await searchUsers(trimmedQuery);
        setUsers(
          response
            .filter((user) => user.id !== authUser.id)
            .map(mapApiUserToUiUser)
        );
        setGroupKnownUsers((prev) => ({
          ...prev,
          ...response
            .filter((user) => user.id !== authUser.id)
            .map(mapApiUserToUiUser)
            .reduce<Record<string, User>>((accumulator, user) => {
              accumulator[user.id] = user;
              return accumulator;
            }, {}),
        }));
      } catch (error) {
        console.error('CipherNet user search error', error);
        setError('Unable to search users right now.');
        setUsers([]);
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [authUser.id, searchQuery]);

  useEffect(() => {
    if (!isGroupDialogOpen) {
      return;
    }

    const trimmedQuery = groupSearchQuery.trim();

    if (!trimmedQuery) {
      setGroupUsers(users);
      setGroupError('');
      setIsLoadingGroupUsers(false);
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      try {
        setIsLoadingGroupUsers(true);
        setGroupError('');
        const response = await searchUsers(trimmedQuery);
        setGroupUsers(
          response
            .filter((user) => user.id !== authUser.id)
            .map(mapApiUserToUiUser),
        );
        setGroupKnownUsers((prev) => ({
          ...prev,
          ...response
            .filter((user) => user.id !== authUser.id)
            .map(mapApiUserToUiUser)
            .reduce<Record<string, User>>((accumulator, user) => {
              accumulator[user.id] = user;
              return accumulator;
            }, {}),
        }));
      } catch (groupSearchError) {
        console.error('CipherNet group user search error', groupSearchError);
        setGroupError('Unable to load users for group creation right now.');
        setGroupUsers([]);
      } finally {
        setIsLoadingGroupUsers(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [authUser.id, groupSearchQuery, isGroupDialogOpen, users]);

  const resetGroupFlow = () => {
    setGroupStep(1);
    setGroupSearchQuery(searchQuery);
    setGroupUsers(users);
    setGroupKnownUsers(
      users.reduce<Record<string, User>>((accumulator, user) => {
        accumulator[user.id] = user;
        return accumulator;
      }, {}),
    );
    setGroupSelection([]);
    setGroupTitle('');
    setGroupError('');
    setIsLoadingGroupUsers(false);
    setIsCreatingGroup(false);
  };

  const handleGroupDialogChange = (open: boolean) => {
    setIsGroupDialogOpen(open);

    if (open) {
      resetGroupFlow();
      return;
    }

    setGroupStep(1);
    setGroupError('');
    setIsCreatingGroup(false);
  };

  const toggleGroupUser = (userId: string) => {
    setGroupSelection((prev) =>
      prev.includes(userId)
        ? prev.filter((currentId) => currentId !== userId)
        : [...prev, userId],
    );
  };

  const handleAdvanceGroupStep = () => {
    if (groupStep === 1) {
      if (groupSelection.length < 2) {
        setGroupError('Select at least two users to create a group chat.');
        return;
      }

      setGroupError('');
      setGroupStep(2);
      return;
    }

    if (!groupTitle.trim()) {
      setGroupError('Enter a group title to continue.');
      return;
    }

    setGroupError('');
    setGroupStep(3);
  };

  const handleCreateGroup = async () => {
    const trimmedGroupTitle = groupTitle.trim();

    if (!trimmedGroupTitle) {
      setGroupError('Enter a group title to continue.');
      return;
    }

    if (groupSelection.length < 2) {
      setGroupError('Select at least two users to create a group chat.');
      setGroupStep(1);
      return;
    }

    try {
      setIsCreatingGroup(true);
      setGroupError('');
      const createdGroup = await createGroupChat({
        title: trimmedGroupTitle,
        participant_ids: groupSelection.map(Number),
      });
      await reloadChats();
      setIsGroupDialogOpen(false);
      navigate(`/chat/${createdGroup.id}`);
    } catch (createGroupError) {
      console.error('CipherNet create group error', createGroupError);
      setGroupError('Unable to create group right now.');
    } finally {
      setIsCreatingGroup(false);
    }
  };

  const selectedGroupUsers = groupSelection
    .map((selectedId) => groupKnownUsers[selectedId])
    .filter((user): user is User => Boolean(user));

  const handleUserClick = async (userId: string) => {
    if (creatingChatId) {
      return;
    }

    try {
      setCreatingChatId(userId);
      setError('');
      console.log('CipherNet creating chat for participant:', userId);
      const chat = await createChat(Number(userId));
      console.log('CipherNet created chatId:', chat.id);
      await reloadChats();
      navigate(`/chat/${chat.id}`);
    } catch (error) {
      console.error('CipherNet create chat error', error);
      setError('Unable to create chat right now.');
    } finally {
      setCreatingChatId(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0a0a]">
      {/* Header */}
      <div className="h-16 border-b border-[rgba(251,191,36,0.1)] bg-[#0f0f0f] px-4 flex items-center gap-3 flex-shrink-0">
        <button
          onClick={() => navigate('/')}
          className="p-2 hover:bg-[rgba(251,191,36,0.1)] rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-[#fbbf24]" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-medium text-[#e5e5e5]">Find Users</h2>
        </div>
        <button
          type="button"
          onClick={() => handleGroupDialogChange(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-[rgba(251,191,36,0.2)] bg-[rgba(251,191,36,0.08)] px-3 py-2 text-sm font-medium text-[#fbbf24] transition-colors hover:bg-[rgba(251,191,36,0.14)]"
        >
          <Users className="w-4 h-4" />
          <span className="hidden sm:inline">Create Group</span>
        </button>
      </div>

      {/* Search bar */}
      <div className="p-4 border-b border-[rgba(251,191,36,0.1)] bg-[#0f0f0f]">
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search by username or name..."
        />
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto">
        {searchQuery === '' ? (
          <EmptyState
            icon={<SearchIcon className="w-8 h-8 text-[#fbbf24]" />}
            title="Search for users"
            description="Enter a username or name to find users to connect with"
          />
        ) : error ? (
          <EmptyState
            icon={<SearchIcon className="w-8 h-8 text-[#fbbf24]" />}
            title="Search unavailable"
            description={error}
          />
        ) : isLoading ? (
          <EmptyState
            icon={<SearchIcon className="w-8 h-8 text-[#fbbf24]" />}
            title="Searching users"
            description="Looking through CipherNet operators"
          />
        ) : users.length === 0 ? (
          <EmptyState
            icon={<SearchIcon className="w-8 h-8 text-[#fbbf24]" />}
            title="User not found"
            description="Try adjusting your search query"
          />
        ) : (
          <div className="divide-y divide-[rgba(251,191,36,0.1)]">
            {users.map((user) => (
              <button
                key={user.id}
                onClick={() => handleUserClick(user.id)}
                disabled={creatingChatId === user.id}
                className={cn(
                  'w-full px-4 py-4 flex items-center gap-3',
                  'hover:bg-[rgba(251,191,36,0.05)] transition-colors',
                  'group relative disabled:opacity-60'
                )}
              >
                <UserAvatar user={user} size="md" showStatus />
                
                <div className="flex-1 text-left">
                  <h4 className="font-medium text-[#e5e5e5] mb-0.5">
                    {user.displayName}
                  </h4>
                  <p className="text-sm text-[#737373]">@{user.username}</p>
                  {user.bio && (
                    <p className="text-xs text-[#737373] mt-1">{user.bio}</p>
                  )}
                </div>

                <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="px-3 py-2 rounded-lg bg-[#fbbf24] text-[#0a0a0a] text-sm font-medium flex items-center gap-2">
                    <UserPlus className="w-4 h-4" />
                    {creatingChatId === user.id ? 'Starting...' : 'Start Chat'}
                  </div>
                </div>

                {/* Hover effect */}
                <div className="absolute inset-0 border-l-2 border-[#fbbf24] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
              </button>
            ))}
          </div>
        )}
      </div>

      <Dialog open={isGroupDialogOpen} onOpenChange={handleGroupDialogChange}>
        <DialogContent className="border-[rgba(251,191,36,0.15)] bg-[#0f0f0f] p-0 text-[#e5e5e5] shadow-2xl sm:max-w-2xl">
          <DialogHeader className="border-b border-[rgba(251,191,36,0.1)] px-6 py-5 text-left">
            <DialogTitle className="text-[#fbbf24]">
              {groupStep === 1
                ? 'Create Group'
                : groupStep === 2
                  ? 'Group Title'
                  : 'Confirm Group'}
            </DialogTitle>
            <DialogDescription className="text-[#737373]">
              {groupStep === 1
                ? 'Select multiple users to start a Telegram-style group chat.'
                : groupStep === 2
                  ? 'Choose the title that will appear in the sidebar and header.'
                  : 'Review the details and create the group chat.'}
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 py-5">
            <div className="mb-5 flex items-center gap-2">
              {[1, 2, 3].map((step) => (
                <div
                  key={step}
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full border text-sm font-medium transition-colors',
                    groupStep === step
                      ? 'border-[#fbbf24] bg-[rgba(251,191,36,0.12)] text-[#fbbf24]'
                      : groupStep > step
                        ? 'border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.12)] text-[#10b981]'
                        : 'border-[rgba(251,191,36,0.12)] bg-[#141414] text-[#737373]',
                  )}
                >
                  {groupStep > step ? <Check className="w-4 h-4" /> : step}
                </div>
              ))}
            </div>

            {groupStep === 1 && (
              <div className="space-y-4">
                <SearchBar
                  value={groupSearchQuery}
                  onChange={setGroupSearchQuery}
                  placeholder="Search users to add..."
                />

                {groupSelection.length > 0 && (
                  <div className="rounded-xl border border-[rgba(251,191,36,0.12)] bg-[#141414] p-3">
                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-[#737373]">
                      Selected ({groupSelection.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedGroupUsers.map((user) => (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => toggleGroupUser(user.id)}
                          className="inline-flex items-center gap-2 rounded-full border border-[rgba(251,191,36,0.15)] bg-[rgba(251,191,36,0.08)] px-3 py-1.5 text-sm text-[#e5e5e5] transition-colors hover:bg-[rgba(251,191,36,0.14)]"
                        >
                          <span>{user.displayName}</span>
                          <span className="text-[#fbbf24]">x</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="max-h-[320px] overflow-y-auto rounded-xl border border-[rgba(251,191,36,0.1)] bg-[#0a0a0a]">
                  {groupError && (
                    <div className="border-b border-[rgba(239,68,68,0.15)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-sm text-[#fca5a5]">
                      {groupError}
                    </div>
                  )}
                  {isLoadingGroupUsers ? (
                    <div className="px-4 py-8 text-center text-sm text-[#737373]">
                      Loading users...
                    </div>
                  ) : groupUsers.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-[#737373]">
                      {groupSearchQuery.trim()
                        ? 'No users match this search.'
                        : 'Search for users to add to the group.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-[rgba(251,191,36,0.08)]">
                      {groupUsers.map((user) => {
                        const isSelected = groupSelection.includes(user.id);

                        return (
                          <div
                            key={user.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => toggleGroupUser(user.id)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                toggleGroupUser(user.id);
                              }
                            }}
                            className={cn(
                              'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors',
                              isSelected
                                ? 'bg-[rgba(251,191,36,0.08)]'
                                : 'hover:bg-[rgba(251,191,36,0.04)]',
                            )}
                          >
                            <Checkbox
                              checked={isSelected}
                              tabIndex={-1}
                              className="pointer-events-none border-[rgba(251,191,36,0.25)] data-[state=checked]:bg-[#fbbf24] data-[state=checked]:text-[#0a0a0a] data-[state=checked]:border-[#fbbf24]"
                            />
                            <UserAvatar user={user} size="md" showStatus />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-[#e5e5e5]">
                                {user.displayName}
                              </p>
                              <p className="truncate text-xs text-[#737373]">
                                @{user.username}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {groupStep === 2 && (
              <div className="space-y-4">
                {groupError && (
                  <div className="rounded-lg border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-sm text-[#fca5a5]">
                    {groupError}
                  </div>
                )}
                <div className="rounded-xl border border-[rgba(251,191,36,0.12)] bg-[#141414] p-4">
                  <p className="mb-2 text-xs font-medium uppercase tracking-wider text-[#737373]">
                    Participants
                  </p>
                  <p className="text-sm text-[#e5e5e5]">
                    {groupSelection.length} users selected
                  </p>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#e5e5e5]">
                    Group title
                  </label>
                  <Input
                    value={groupTitle}
                    onChange={(event) => setGroupTitle(event.target.value)}
                    placeholder="Enter group title"
                    maxLength={100}
                    className="border-[rgba(251,191,36,0.15)] bg-[#141414] text-[#e5e5e5] placeholder:text-[#737373]"
                  />
                </div>
              </div>
            )}

            {groupStep === 3 && (
              <div className="space-y-4">
                {groupError && (
                  <div className="rounded-lg border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-sm text-[#fca5a5]">
                    {groupError}
                  </div>
                )}
                <div className="rounded-xl border border-[rgba(251,191,36,0.12)] bg-[#141414] p-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                    Group title
                  </p>
                  <p className="mt-1 text-lg font-medium text-[#fbbf24]">
                    {groupTitle.trim()}
                  </p>
                </div>
                <div className="rounded-xl border border-[rgba(251,191,36,0.12)] bg-[#141414] p-4">
                  <p className="mb-3 text-xs font-medium uppercase tracking-wider text-[#737373]">
                    Members ({groupSelection.length})
                  </p>
                  <div className="space-y-2">
                    {selectedGroupUsers.map((user) => (
                      <div key={user.id} className="flex items-center gap-3">
                        <UserAvatar user={user} size="sm" showStatus />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#e5e5e5]">
                            {user.displayName}
                          </p>
                          <p className="truncate text-xs text-[#737373]">
                            @{user.username}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="border-t border-[rgba(251,191,36,0.1)] px-6 py-4">
            {groupStep > 1 && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setGroupError('');
                  setGroupStep((prev) => (prev === 3 ? 2 : 1));
                }}
                className="justify-center text-[#737373] hover:bg-[rgba(251,191,36,0.06)] hover:text-[#fbbf24]"
              >
                Back
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsGroupDialogOpen(false)}
              className="border-[rgba(251,191,36,0.15)] bg-[#141414] text-[#e5e5e5] hover:bg-[rgba(251,191,36,0.06)] hover:text-[#fbbf24]"
            >
              Cancel
            </Button>
            {groupStep < 3 ? (
              <Button
                type="button"
                onClick={handleAdvanceGroupStep}
                className="bg-[#fbbf24] text-[#0a0a0a] hover:bg-[#f59e0b]"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleCreateGroup}
                disabled={isCreatingGroup}
                className="bg-[#fbbf24] text-[#0a0a0a] hover:bg-[#f59e0b]"
              >
                {isCreatingGroup ? 'Creating...' : 'Create Group'}
                <Users className="w-4 h-4" />
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
