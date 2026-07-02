from django.shortcuts import get_object_or_404
from django.contrib.auth.models import User as DjangoUser
from django.contrib.auth.hashers import make_password, check_password
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Profile, Post, Comment, Notification
import json


@api_view(['GET'])
def home(request):
    return Response({
        'message': '🚀 Vibe Backend API is running!',
        'version': '1.0'
    })


@api_view(['POST'])
def register(request):
    data = request.data

    if not all([data.get('username'), data.get('email'), data.get('password'), data.get('name')]):
        return Response({'error': 'All fields required'}, status=400)

    if DjangoUser.objects.filter(email=data['email']).exists():
        return Response({'error': 'Email already registered'}, status=400)

    if DjangoUser.objects.filter(username=data['username']).exists():
        return Response({'error': 'Username already taken'}, status=400)

    user = DjangoUser.objects.create(
        username=data['username'],
        email=data['email'],
        password=make_password(data['password'])
    )

    profile = Profile.objects.create(
        user=user,
        name=data['name'],
        bio=data.get('bio', ''),
        avatar=data.get('avatar', '')
    )

    return Response({
        'message': 'Registered successfully',
        'user': profile.to_dict()
    }, status=201)


@api_view(['POST'])
def login(request):
    data = request.data

    try:
        user = DjangoUser.objects.get(email=data['email'])
    except DjangoUser.DoesNotExist:
        return Response({'error': 'Invalid credentials'}, status=401)

    if not check_password(data['password'], user.password):
        return Response({'error': 'Invalid credentials'}, status=401)

    try:
        profile = user.profile
    except:
        profile = Profile.objects.create(user=user, name=user.username)

    return Response({
        'message': 'Login successful',
        'user': profile.to_dict()
    })


@api_view(['GET'])
def get_users(request):
    profiles = Profile.objects.all()
    return Response([p.to_dict() for p in profiles])


@api_view(['GET'])
def get_user(request, user_id):
    profile = get_object_or_404(Profile, user_id=user_id)
    return Response(profile.to_dict())


@api_view(['PUT'])
def update_user(request, user_id):
    profile = get_object_or_404(Profile, user_id=user_id)
    data = request.data

    profile.name = data.get('name', profile.name)
    profile.bio = data.get('bio', profile.bio)
    profile.avatar = data.get('avatar', profile.avatar)
    profile.cover = data.get('cover', profile.cover)
    profile.location = data.get('location', profile.location)
    profile.website = data.get('website', profile.website)
    profile.mood = data.get('mood', profile.mood)

    profile.save()
    return Response(profile.to_dict())


@api_view(['POST'])
def follow_user(request, user_id):
    target_profile = get_object_or_404(Profile, user_id=user_id)
    follower_id = request.data.get('follower_id')
    follower_profile = get_object_or_404(Profile, user_id=follower_id)

    followers = target_profile.get_followers()
    if follower_id not in followers:
        followers.append(follower_id)
        target_profile.followers = json.dumps(followers)
        target_profile.save()

    following = follower_profile.get_following()
    if user_id not in following:
        following.append(user_id)
        follower_profile.following = json.dumps(following)
        follower_profile.save()

    Notification.objects.create(
        recipient=target_profile.user,
        sender=follower_profile.user,
        notification_type='follow',
        message='started following you'
    )

    return Response({'message': 'Followed successfully'})


@api_view(['POST'])
def unfollow_user(request, user_id):
    target_profile = get_object_or_404(Profile, user_id=user_id)
    follower_id = request.data.get('follower_id')
    follower_profile = get_object_or_404(Profile, user_id=follower_id)

    followers = target_profile.get_followers()
    if follower_id in followers:
        followers.remove(follower_id)
        target_profile.followers = json.dumps(followers)
        target_profile.save()

    following = follower_profile.get_following()
    if user_id in following:
        following.remove(user_id)
        follower_profile.following = json.dumps(following)
        follower_profile.save()

    return Response({'message': 'Unfollowed successfully'})


@api_view(['GET'])
def get_posts(request):
    posts = Post.objects.all().order_by('-created_at')
    return Response([p.to_dict() for p in posts])


@api_view(['POST'])
def create_post(request):
    data = request.data
    user = get_object_or_404(DjangoUser, id=data['user_id'])

    post = Post.objects.create(
        user=user,
        content=data['content'],
        image=data.get('image', ''),
        mood=data.get('mood', ''),
        location=data.get('location', ''),
        hashtags=json.dumps(data.get('hashtags', []))
    )

    return Response(post.to_dict(), status=201)


@api_view(['GET'])
def get_post(request, post_id):
    post = get_object_or_404(Post, id=post_id)
    return Response(post.to_dict())


@api_view(['DELETE'])
def delete_post(request, post_id):
    post = get_object_or_404(Post, id=post_id)
    post.delete()
    return Response({'message': 'Post deleted'})


@api_view(['POST'])
def like_post(request, post_id):
    post = get_object_or_404(Post, id=post_id)
    user_id = request.data.get('user_id')

    likes = post.get_likes()

    if user_id in likes:
        likes.remove(user_id)
        action = 'unliked'
    else:
        likes.append(user_id)
        action = 'liked'

        if post.user.id != user_id:
            try:
                sender = DjangoUser.objects.get(id=user_id)
                Notification.objects.create(
                    recipient=post.user,
                    sender=sender,
                    notification_type='like',
                    post=post,
                    message='liked your post'
                )
            except:
                pass

    post.likes = json.dumps(likes)
    post.save()

    return Response({
        'message': f'Post {action}',
        'likes_count': len(likes),
        'likes': likes
    })


@api_view(['GET'])
def get_comments(request, post_id):
    comments = Comment.objects.filter(post_id=post_id).order_by('-created_at')
    return Response([c.to_dict() for c in comments])


@api_view(['POST'])
def add_comment(request, post_id):
    post = get_object_or_404(Post, id=post_id)
    user = get_object_or_404(DjangoUser, id=request.data['user_id'])

    comment = Comment.objects.create(
        post=post,
        user=user,
        content=request.data['content']
    )

    if post.user.id != user.id:
        Notification.objects.create(
            recipient=post.user,
            sender=user,
            notification_type='comment',
            post=post,
            message='commented on your post'
        )

    return Response(comment.to_dict(), status=201)


@api_view(['DELETE'])
def delete_comment(request, comment_id):
    comment = get_object_or_404(Comment, id=comment_id)
    comment.delete()
    return Response({'message': 'Comment deleted'})


@api_view(['GET'])
def get_notifications(request, user_id):
    notifications = Notification.objects.filter(recipient_id=user_id).order_by('-created_at')
    return Response([n.to_dict() for n in notifications])


@api_view(['POST'])
def mark_notification_read(request, notif_id):
    notif = get_object_or_404(Notification, id=notif_id)
    notif.is_read = True
    notif.save()
    return Response({'message': 'Marked as read'})


@api_view(['POST'])
def mark_all_notifications_read(request, user_id):
    Notification.objects.filter(recipient_id=user_id).update(is_read=True)
    return Response({'message': 'All marked as read'})