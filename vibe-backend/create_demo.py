"""
Create demo users and posts for testing
"""

import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'vibe.settings')
django.setup()

from django.contrib.auth.models import User
from django.contrib.auth.hashers import make_password
from api.models import Profile, Post
import json


def create_demo():
    print("🚀 Creating demo data...")

    demo_users = [
        {
            'username': 'alexandra',
            'email': 'alexa@vibe.com',
            'name': 'Alexandra',
            'bio': '✨ Designer & Creator | Coffee lover ☕',
            'is_verified': True
        },
        {
            'username': 'alexdesign',
            'email': 'alex@vibe.com',
            'name': 'Alex Rivera',
            'bio': '🎨 UI/UX Designer',
            'is_verified': True
        },
        {
            'username': 'sarahcodes',
            'email': 'sarah@vibe.com',
            'name': 'Sarah Chen',
            'bio': '💻 Full Stack Developer',
            'is_verified': False
        },
        {
            'username': 'mikephoto',
            'email': 'mike@vibe.com',
            'name': 'Mike Johnson',
            'bio': '📸 Photographer',
            'is_verified': True
        }
    ]

    created_users = []
    for u_data in demo_users:
        if User.objects.filter(email=u_data['email']).exists():
            user = User.objects.get(email=u_data['email'])
            print(f"⏭️  User {u_data['username']} already exists")
        else:
            user = User.objects.create(
                username=u_data['username'],
                email=u_data['email'],
                password=make_password('123456')
            )
            Profile.objects.create(
                user=user,
                name=u_data['name'],
                bio=u_data['bio'],
                is_verified=u_data['is_verified']
            )
            print(f"✅ Created user: {u_data['username']}")

        created_users.append(user)

    demo_posts = [
        {
            'user': created_users[0],
            'content': 'Just building a small project ✨ #coding #fun',
            'mood': '✨',
            'hashtags': ['coding', 'fun']
        },
        {
            'user': created_users[1],
            'content': 'Finished redesigning our company dashboard! 🎨 #design #ui',
            'mood': '🔥',
            'hashtags': ['design', 'ui']
        },
        {
            'user': created_users[2],
            'content': 'Just deployed my first open-source project! 🚀 #opensource',
            'mood': '💪',
            'hashtags': ['opensource', 'coding']
        },
        {
            'user': created_users[3],
            'content': 'Golden hour magic at the beach today 🌅 #photography #nature',
            'mood': '😍',
            'hashtags': ['photography', 'nature']
        }
    ]

    for p_data in demo_posts:
        post = Post.objects.create(
            user=p_data['user'],
            content=p_data['content'],
            mood=p_data['mood'],
            hashtags=json.dumps(p_data['hashtags'])
        )
        print(f"✅ Created post by {p_data['user'].username}")

    print("\n🎉 Demo data created successfully!")
    print(f"📊 Total users: {User.objects.count()}")
    print(f"📊 Total posts: {Post.objects.count()}")
    print("\n🔑 Demo Login:")
    print("   Email: alexa@vibe.com")
    print("   Password: 123456")


if __name__ == '__main__':
    create_demo()